'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, Volume2, Sparkles, CheckCircle2, ArrowRight, Globe2, X, AlertCircle } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/lib/constants';
import { detectVoiceLanguage, synthesizeSpeech } from '@/lib/api';
import { VoiceOnboardingResponse } from '@/lib/types';

interface VoiceOnboardingProps {
  isOpen: boolean;
  onClose: () => void;
  onLanguageSelected: (langCode: string, greeting?: string) => void;
}

export const VoiceOnboarding: React.FC<VoiceOnboardingProps> = ({
  isOpen,
  onClose,
  onLanguageSelected,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<VoiceOnboardingResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [isPlayingGreeting, setIsPlayingGreeting] = useState<boolean>(false);
  const greetingAudioRef = useRef<HTMLAudioElement | null>(null);

  const handlePlayGreeting = async () => {
    if (!result?.greeting) return;
    if (isPlayingGreeting) {
      if (greetingAudioRef.current) {
        greetingAudioRef.current.pause();
        greetingAudioRef.current = null;
      }
      setIsPlayingGreeting(false);
      return;
    }

    try {
      setIsPlayingGreeting(true);
      const blob = await synthesizeSpeech(result.greeting, result.language_code);
      if (!blob) {
        setIsPlayingGreeting(false);
        return;
      }
      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      greetingAudioRef.current = audio;
      audio.onended = () => setIsPlayingGreeting(false);
      audio.onerror = () => setIsPlayingGreeting(false);
      await audio.play();
    } catch (e) {
      console.warn('Greeting playback error:', e);
      setIsPlayingGreeting(false);
    }
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Clean up all audio hardware & recording resources
  const cleanupResources = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setIsRecording(false);
        setIsProcessing(false);
        setResult(null);
        setErrorMsg(null);
        cleanupResources();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, cleanupResources]);

  if (!isOpen) return null;

  const startRecording = async () => {
    setErrorMsg(null);
    setResult(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // 1. Web Audio API volume level analyzer for true acoustic meter
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateVolume = () => {
            if (!streamRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            setAudioLevel(Math.min(100, Math.round(avg * 1.8)));
            animFrameRef.current = requestAnimationFrame(updateVolume);
          };
          updateVolume();
        }
      } catch (audioErr) {
        console.warn('AudioContext volume metering unavailable:', audioErr);
      }

      // 2. Cross-browser MIME selection for high-fidelity audio capture
      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
          mimeType = 'audio/ogg;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        }
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setIsProcessing(true);
        cleanupResources();

        const chunks = audioChunksRef.current;
        const totalSize = chunks.reduce((acc, c) => acc + c.size, 0);

        if (totalSize === 0) {
          setIsProcessing(false);
          setErrorMsg('No audio detected. Please ensure your microphone is unmuted, or select a dialect below.');
          return;
        }

        const audioBlob = new Blob(chunks, { type: mimeType });
        try {
          // Send pure audio stream directly to Gemini multimodal dialect recognizer
          const res = await detectVoiceLanguage(audioBlob);
          setResult(res);
        } catch (err: any) {
          console.error('Voice processing error:', err);
          setErrorMsg('Dialect detection encountered an issue. You can pick your language below.');
        } finally {
          setIsProcessing(false);
        }
      };

      // Buffer chunks continuously every 100ms
      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.warn('Microphone access denied or error:', err);
      setIsRecording(false);
      cleanupResources();
      setErrorMsg('Microphone access was denied or not found. Please enable mic access or select a dialect below.');
    }
  };

  const stopRecording = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        cleanupResources();
      }
    } catch (e) {
      console.warn('Error during stopRecording:', e);
      cleanupResources();
    } finally {
      setIsRecording(false);
    }
  };

  const handleSimulateSample = (langCode: string, sampleText: string, dialectLabel: string) => {
    const lang = SUPPORTED_LANGUAGES.find((l) => l.code === langCode) || SUPPORTED_LANGUAGES[0];
    setIsProcessing(true);
    setTimeout(() => {
      setResult({
        language_code: lang.code,
        language_name: dialectLabel,
        transcription: sampleText,
        confidence: 0.98,
        greeting: lang.greeting,
      });
      setIsProcessing(false);
    }, 500);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(3, 7, 18, 0.88)',
        backdropFilter: 'blur(20px)',
        padding: '16px',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '540px',
          background: 'linear-gradient(165deg, rgba(15, 23, 42, 0.96), rgba(8, 12, 22, 0.98))',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(56, 189, 248, 0.15)',
          padding: '28px',
          borderRadius: '24px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '18px',
            right: '18px',
            background: 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            color: 'var(--text-muted)',
            borderRadius: '50%',
            width: '34px',
            height: '34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(56, 189, 248, 0.12)',
              color: 'var(--accent-cyan)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
              marginBottom: '10px',
            }}
          >
            <Sparkles size={14} />
            HIMALAYAN DIALECT RECOGNITION
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffffff', marginBottom: '6px' }}>
            Speak in Your Dialect or Language
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Speak naturally in <strong>Garhwali</strong>, <strong>Kumaoni</strong>, <strong>Hindi</strong>, <strong>Hinglish</strong>, or <strong>English</strong>. Our dedicated Voice AI engine accurately detects your words and dialect.
          </p>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '12px',
              padding: '10px 14px',
              marginBottom: '16px',
              fontSize: '0.8rem',
              color: '#f87171',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Central Mic & Audio Feedback */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '16px 0' }}>
          <div style={{ position: 'relative' }}>
            {/* Animated Glow Rings */}
            {isRecording && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    inset: '-20px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(239, 68, 68, 0.4) 0%, transparent 70%)',
                    animation: 'pulseGlow 1.2s infinite',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: '-36px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, transparent 75%)',
                    animation: 'pulseGlow 2s infinite',
                  }}
                />
              </>
            )}

            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              title={isRecording ? 'Click to Stop Recording' : 'Click to Start Speaking'}
              style={{
                width: '88px',
                height: '88px',
                borderRadius: '50%',
                background: isRecording
                  ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                  : 'linear-gradient(135deg, #0284c7, #38bdf8)',
                border: '3px solid rgba(255, 255, 255, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isProcessing ? 'wait' : 'pointer',
                boxShadow: isRecording
                  ? '0 0 40px rgba(239, 68, 68, 0.8)'
                  : '0 0 35px rgba(56, 189, 248, 0.5)',
                transition: 'all 0.25s ease',
              }}
            >
              {isRecording ? <Square size={34} fill="#ffffff" color="#ffffff" /> : <Mic size={38} color="#ffffff" />}
            </button>
          </div>

          {/* Recording Timer & Unmissable Stop Button */}
          <div style={{ marginTop: '14px', textAlign: 'center' }}>
            {isRecording ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#ef4444',
                      animation: 'criticalPulse 0.8s infinite',
                    }}
                  />
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#f87171' }}>
                    Listening... 00:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={stopRecording}
                  style={{
                    marginTop: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
                    border: '1px solid #fca5a5',
                    color: '#ffffff',
                    padding: '8px 22px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 0 20px rgba(239, 68, 68, 0.6)',
                  }}
                >
                  <Square size={14} fill="#ffffff" />
                  <span>STOP & DETECT DIALECT</span>
                </button>
              </div>
            ) : isProcessing ? (
              <span style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                Voice AI analyzing phonetics, dialect & vocabulary...
              </span>
            ) : (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Tap the microphone to speak, or pick a sample dialect below
              </span>
            )}
          </div>

          {/* Real Audio Level Visualizer Waveform */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '32px', marginTop: '12px' }}>
            {[4, 12, 22, 16, 28, 14, 24, 10, 18, 6].map((baseHeight, i) => {
              const liveHeight = isRecording
                ? Math.max(6, Math.min(32, Math.round(baseHeight * (0.3 + (audioLevel / 100) * 1.5))))
                : 4;
              return (
                <span
                  key={i}
                  style={{
                    width: '4px',
                    height: `${liveHeight}px`,
                    background: isRecording ? (audioLevel > 20 ? '#38bdf8' : '#ef4444') : 'rgba(255, 255, 255, 0.15)',
                    borderRadius: '2px',
                    transition: 'height 0.1s ease',
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Dialect Detection Result Card */}
        {result && (
          <div
            style={{
              background: 'rgba(16, 23, 38, 0.95)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: '16px',
              padding: '16px',
              marginBottom: '18px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={18} color="#10b981" />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff' }}>
                  Dialect Identified: <span style={{ color: 'var(--accent-cyan)' }}>{result.language_name}</span>
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: 'rgba(16, 185, 129, 0.15)',
                  color: '#34d399',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {Math.round(result.confidence * 100)}% Confidence
              </span>
            </div>

            {result.transcription && (
              <div style={{ marginBottom: '10px', padding: '8px 12px', background: 'rgba(255, 255, 255, 0.04)', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '2px' }}>EXACT WORDS SPOKEN:</div>
                <div style={{ fontSize: '0.9rem', color: '#f1f5f9', fontWeight: 600 }}>
                  &quot;{result.transcription}&quot;
                </div>
              </div>
            )}

            <div
              style={{
                background: 'rgba(56, 189, 248, 0.08)',
                borderLeft: '3px solid var(--accent-cyan)',
                padding: '10px 14px',
                borderRadius: '0 8px 8px 0',
                fontSize: '0.85rem',
                color: '#e0f2fe',
                fontWeight: 500,
                marginBottom: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span>{result.greeting}</span>
              <button
                type="button"
                onClick={handlePlayGreeting}
                style={{
                  background: 'rgba(56, 189, 248, 0.2)',
                  border: '1px solid var(--accent-cyan)',
                  borderRadius: '6px',
                  color: 'var(--accent-cyan)',
                  padding: '4px 10px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                <Volume2 size={13} />
                <span>{isPlayingGreeting ? 'Stop' : 'Listen'}</span>
              </button>
            </div>

            <button
              onClick={() => {
                onLanguageSelected(result.language_code, result.greeting);
                onClose();
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
                border: 'none',
                color: '#ffffff',
                padding: '12px 16px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                boxShadow: 'var(--glow-cyan)',
              }}
            >
              <span>Configure in {result.language_name} & Enter</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* 1-Click Interactive Dialect Samples */}
        {!result && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              <Volume2 size={13} />
              <span>TEST AUTHENTIC DIALECT SAMPLES:</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {/* Garhwali Sample */}
              <button
                onClick={() => handleSimulateSample('garh', 'बद्रीनाथ मा आज पाणी पड्युं च क्या?', 'Garhwali (गढ़वाली)')}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'var(--text-primary)',
                  fontSize: '0.75rem',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>🏔️ Garhwali (गढ़वाली)</div>
                <div style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  &quot;बद्रीनाथ मा पाणी पड्युं च?&quot;
                </div>
              </button>

              {/* Kumaoni Sample */}
              <button
                onClick={() => handleSimulateSample('kuma', 'नैनीताल मा आज पानी पडून छ क्या?', 'Kumaoni (कुमाऊँनी)')}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'var(--text-primary)',
                  fontSize: '0.75rem',
                }}
              >
                <div style={{ fontWeight: 700, color: '#38bdf8' }}>🌲 Kumaoni (कुमाऊँनी)</div>
                <div style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  &quot;नैनीताल मा पानी पडून छ?&quot;
                </div>
              </button>

              {/* Hindi Sample */}
              <button
                onClick={() => handleSimulateSample('hi', 'क्या चमोली और केदारनाथ में आज भूस्खलन का खतरा है?', 'Hindi (हिन्दी)')}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'var(--text-primary)',
                  fontSize: '0.75rem',
                }}
              >
                <div style={{ fontWeight: 700, color: '#f59e0b' }}>🇮🇳 Hindi (हिन्दी)</div>
                <div style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  &quot;चमोली में भूस्खलन खतरा?&quot;
                </div>
              </button>

              {/* English Sample */}
              <button
                onClick={() => handleSimulateSample('en', 'What is the flash flood risk in Dehradun today?', 'English')}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'var(--text-primary)',
                  fontSize: '0.75rem',
                }}
              >
                <div style={{ fontWeight: 700, color: '#10b981' }}>🇬🇧 English</div>
                <div style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  &quot;Dehradun flood risk?&quot;
                </div>
              </button>
            </div>

            {/* Direct Language Grid */}
            <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                <Globe2 size={13} />
                <span>DIRECT DIALECT & LANGUAGE SELECT:</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      onLanguageSelected(l.code, l.greeting);
                      onClose();
                    }}
                    style={{
                      background: 'rgba(16, 23, 38, 0.8)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      color: 'var(--text-secondary)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {l.native}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
