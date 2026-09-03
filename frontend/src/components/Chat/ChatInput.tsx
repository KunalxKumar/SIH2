'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Mic, Square, Loader2 } from 'lucide-react';
import { getTranslation } from '@/lib/translations';
import { transcribeVoiceAudio } from '@/lib/api';

interface ChatInputProps {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  currentLanguage?: string;
  onVoiceTrigger?: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  currentLanguage = 'en',
}) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [listeningSeconds, setListeningSeconds] = useState(0);
  const [transcriptionNotice, setTranscriptionNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const t = getTranslation(currentLanguage);

  const isHindi = currentLanguage === 'hi' || currentLanguage === 'garh' || currentLanguage === 'kuma';
  const suggestions = isHindi
    ? [
        'क्या बद्रीनाथ मार्ग भूस्खलन से सुरक्षित है?',
        'आज शाम को नैनीताल या मसूरी में बारिश होगी?',
        'उत्तराखंड के 13 जिलों का 3D आपदा मानचित्र दिखाएं',
        'टिहरी में किसान आगामी बारिश के लिए क्या करें?',
        'चमोली में बादल फटने का कारण बताएं',
        'NH-58 पर यात्रा कर रहे श्रद्धालुओं के लिए परामर्श',
      ]
    : [
        'Is the Badrinath route safe from landslides today?',
        'Will it rain in Nainital or Mussoorie this evening?',
        'Open the 3D GIS Risk Map for all 13 districts',
        'What should terrace farmers in Tehri do with upcoming rain?',
        'Explain why cloudbursts happen in Chamoli',
        'Advisory for pilgrims driving on NH-58',
      ];

  const stopAllMedia = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, [stopAllMedia]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  const startVoiceInput = async () => {
    audioChunksRef.current = [];
    setListeningSeconds(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Cross-browser MIME selection for high-fidelity audio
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
        setIsListening(false);
        stopAllMedia();

        const chunks = audioChunksRef.current;
        const totalBytes = chunks.reduce((acc, c) => acc + c.size, 0);

        if (totalBytes > 200) {
          setIsTranscribing(true);
          setTranscriptionNotice(null);
          const audioBlob = new Blob(chunks, { type: mimeType });
          try {
            const res = await transcribeVoiceAudio(audioBlob, currentLanguage);
            if (res.transcription && res.transcription.trim()) {
              setInput((prev) => {
                const cleanPrev = prev.trim();
                const trans = res.transcription.trim();
                return cleanPrev ? `${cleanPrev} ${trans}` : trans;
              });
              setTranscriptionNotice(null);
            } else {
              setTranscriptionNotice('No clear speech detected. Speak closer to the microphone.');
              setTimeout(() => setTranscriptionNotice(null), 4000);
            }
          } catch (e) {
            console.warn('Backend audio transcription notice:', e);
            setTranscriptionNotice('Transcription failed to connect. Ensure FastAPI backend is active.');
            setTimeout(() => setTranscriptionNotice(null), 4000);
          } finally {
            setIsTranscribing(false);
          }
        } else {
          setTranscriptionNotice('Recording was too short. Tap the mic and speak a phrase.');
          setTimeout(() => setTranscriptionNotice(null), 3500);
        }
      };

      // Continuous 100ms buffering
      mediaRecorder.start(100);
      setIsListening(true);
      setListeningSeconds(0);

      timerRef.current = setInterval(() => {
        setListeningSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      console.warn('Microphone access notice:', err);
      setIsListening(false);
      stopAllMedia();
    }
  };

  const stopVoiceInput = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        stopAllMedia();
      }
    } catch (e) {
      console.warn('Error stopping voice input:', e);
      stopAllMedia();
    } finally {
      setIsListening(false);
    }
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      stopVoiceInput();
    } else {
      startVoiceInput();
    }
  };

  return (
    <div
      style={{
        position: 'sticky',
        bottom: '68px',
        left: 0,
        right: 0,
        padding: '8px 16px',
        background: 'linear-gradient(to top, rgba(7, 9, 14, 0.98), rgba(7, 9, 14, 0.85) 80%, transparent)',
        backdropFilter: 'blur(16px)',
        zIndex: 40,
      }}
    >
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Active Listening Indicator Banner */}
        {isListening && (
          <div
            className="pulse-critical"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              padding: '8px 14px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.18)',
              border: '1px solid rgba(239, 68, 68, 0.6)',
              fontSize: '0.82rem',
              color: '#f87171',
              boxShadow: '0 0 16px rgba(239, 68, 68, 0.25)',
            }}
          >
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
              <strong>Recording Audio... 00:{listeningSeconds < 10 ? `0${listeningSeconds}` : listeningSeconds}</strong>
              <span style={{ color: 'var(--text-secondary)' }}>(Speak in Hindi, Garhwali, Kumaoni, or English)</span>
            </div>

            <button
              type="button"
              onClick={stopVoiceInput}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                border: 'none',
                borderRadius: '8px',
                color: '#ffffff',
                padding: '4px 12px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 0 10px rgba(239, 68, 68, 0.4)',
              }}
            >
              <Square size={12} fill="#ffffff" />
              <span>Done & Transcribe</span>
            </button>
          </div>
        )}

        {isTranscribing && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
              padding: '6px 12px',
              borderRadius: '10px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              fontSize: '0.8rem',
              color: 'var(--accent-cyan)',
            }}
          >
            <Loader2 size={14} className="animate-spin" />
            <span>Transcribing speech with Gemini AI engine...</span>
          </div>
        )}

        {transcriptionNotice && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
              padding: '6px 12px',
              borderRadius: '10px',
              background: 'rgba(234, 179, 8, 0.15)',
              border: '1px solid rgba(234, 179, 8, 0.4)',
              fontSize: '0.8rem',
              color: '#fbbf24',
            }}
          >
            <span>⚠️ {transcriptionNotice}</span>
          </div>
        )}

        {/* Suggestion Chips */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '8px',
            marginBottom: '6px',
          }}
        >
          {suggestions.map((s, idx) => (
            <button
              key={idx}
              onClick={() => onSendMessage(s)}
              disabled={isLoading}
              style={{
                flex: '0 0 auto',
                background: 'rgba(16, 23, 38, 0.85)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '0.75rem',
                fontWeight: 500,
                padding: '5px 10px',
                borderRadius: '999px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(16, 23, 38, 0.95)',
            border: isListening ? '1.5px solid #ef4444' : '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '16px',
            padding: '6px 10px 6px 14px',
            boxShadow: isListening ? '0 0 20px rgba(239, 68, 68, 0.35)' : 'var(--shadow-md)',
            transition: 'all 0.2s ease',
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? 'Speak now... (Tap Stop or Done when finished)' : t.chat_placeholder}
            disabled={isLoading}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              fontSize: '0.9rem',
              fontFamily: 'inherit',
              outline: 'none',
            }}
          />

          {/* Microphone Dictation / Stop Button */}
          <button
            type="button"
            onClick={toggleVoiceInput}
            title={isListening ? 'Stop Recording' : 'Voice Input (Speak in Hindi, Garhwali, Kumaoni, or English)'}
            style={{
              background: isListening ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'rgba(255, 255, 255, 0.08)',
              border: isListening ? '1px solid #f87171' : 'none',
              color: '#ffffff',
              borderRadius: '10px',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: isListening ? '0 0 14px rgba(239, 68, 68, 0.6)' : 'none',
            }}
          >
            {isListening ? <Square size={16} fill="#ffffff" /> : <Mic size={18} color="var(--accent-cyan)" />}
          </button>

          {/* Send Button */}
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            style={{
              background: input.trim() && !isLoading ? 'var(--accent-cyan)' : 'rgba(255, 255, 255, 0.1)',
              color: input.trim() && !isLoading ? '#07090e' : 'var(--text-muted)',
              border: 'none',
              borderRadius: '10px',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: input.trim() && !isLoading ? 'pointer' : 'default',
              boxShadow: input.trim() && !isLoading ? 'var(--glow-cyan)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};
