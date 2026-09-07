'use client';
import { useState, useRef, useEffect, useCallback } from "react";
import { Microphone2, ArrowRight2, VolumeHigh, ShieldTick, MagicStar, CloseCircle } from "iconsax-react";
import { playSnick, playPop } from "../../utils/sound";
import { detectVoiceLanguage, synthesizeSpeech } from "../../lib/api";

const QUICK_LANGUAGES = [
  { code: "en", label: "English", native: "English", greeting: "Hello! I am WeatherGPT, your weather decision intelligence assistant." },
  { code: "hi", label: "Hindi", native: "हिन्दी", greeting: "नमस्ते! मैं WeatherGPT हूँ, आपका मौसम एवं आपदा सतर्कता सहायक।" },
  { code: "garh", label: "Garhwali", native: "गढ़वाली", greeting: "नमस्कार! मैं WeatherGPT छौं, उत्तराखंड मौसम एवं आपदा सतर्कता सहायक।" },
  { code: "kuma", label: "Kumaoni", native: "कुमाऊँनी", greeting: "पैलाग! मैं WeatherGPT छू, उत्तराखंड मौसम एवं आपदा सतर्कता सहायक।" },
  { code: "hinglish", label: "Hinglish", native: "हिंग्लिश", greeting: "Hello! Main WeatherGPT hoon, aapka weather aur disaster advisory assistant." },
];

export function LoginPage({ onLogin }) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [detectedResult, setDetectedResult] = useState(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const animFrameRef = useRef(null);
  const currentAudioRef = useRef(null);
  const recognitionRef = useRef(null);

  const cleanupAudio = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try {
        audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
      } catch {}
      currentAudioRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    return () => cleanupAudio();
  }, [cleanupAudio]);

  // Play audio greeting using Edge Neural TTS or SpeechSynthesis
  async function playGreeting(greetingText, langCode = "hi") {
    if (!greetingText) return;
    try {
      setIsPlayingAudio(true);
      const blob = await synthesizeSpeech(greetingText, langCode);
      if (blob) {
        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        currentAudioRef.current = audio;
        audio.onended = () => setIsPlayingAudio(false);
        audio.onerror = () => {
          fallbackSpeechSynthesis(greetingText, langCode);
        };
        await audio.play();
        return;
      }
    } catch {
      fallbackSpeechSynthesis(greetingText, langCode);
    }
  }

  function fallbackSpeechSynthesis(text, langCode) {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langCode === "en" ? "en-IN" : "hi-IN";
        utterance.onend = () => setIsPlayingAudio(false);
        utterance.onerror = () => setIsPlayingAudio(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsPlayingAudio(false);
      }
    } else {
      setIsPlayingAudio(false);
    }
  }

  async function startListening() {
    if (isListening || isProcessing) return;
    playSnick(850);
    setErrorMsg(null);
    setTranscript("");
    setDetectedResult(null);
    audioChunksRef.current = [];

    try {
      if (typeof window === "undefined" || !navigator?.mediaDevices?.getUserMedia) {
        setErrorMsg("Voice requires HTTPS context. Entering dashboard in Hindi...");
        try {
          localStorage.setItem("weathergpt_language", "hi");
          localStorage.setItem("weathergpt_authenticated", "true");
        } catch {}
        setTimeout(() => {
          onLogin("hi");
        }, 800);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Web Audio API volume meter for reactive pulse animation
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const checkVolume = () => {
            if (!streamRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            setAudioLevel(Math.min(1, avg / 80));
            animFrameRef.current = requestAnimationFrame(checkVolume);
          };
          checkVolume();
        }
      } catch (err) {
        console.warn("Volume analyzer setup warning:", err);
      }

      // Web Speech API for real-time live transcription
      if (typeof window !== "undefined") {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
          try {
            const recognition = new SpeechRecognition();
            recognitionRef.current = recognition;
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = "hi-IN";

            recognition.onresult = (event) => {
              let currentTranscript = "";
              for (let i = 0; i < event.results.length; i++) {
                currentTranscript += event.results[i][0].transcript;
              }
              if (currentTranscript) {
                setTranscript(currentTranscript);
              }
            };

            recognition.onerror = () => {};
            recognition.start();
          } catch {}
        }
      }

      // MediaRecorder for neural audio upload
      let mimeType = "audio/webm";
      if (typeof MediaRecorder !== "undefined") {
        if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
          mimeType = "audio/webm;codecs=opus";
        } else if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) {
          mimeType = "audio/ogg;codecs=opus";
        }
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        setIsProcessing(true);
        cleanupAudio();

        const chunks = audioChunksRef.current;
        const totalBytes = chunks.reduce((acc, c) => acc + c.size, 0);

        if (totalBytes === 0 && !transcript) {
          setIsProcessing(false);
          setErrorMsg("No audio detected. Defaulting to Hindi and entering dashboard...");
          try {
            localStorage.setItem("weathergpt_language", "hi");
            localStorage.setItem("weathergpt_authenticated", "true");
          } catch {}
          setTimeout(() => {
            onLogin("hi");
          }, 800);
          return;
        }

        const audioBlob = new Blob(chunks, { type: mimeType });

        try {
          // Send to backend for neural transcription and Himalayan dialect detection
          const res = await detectVoiceLanguage(audioBlob);
          const finalResult = {
            ...res,
            transcription: transcript || res.transcription || "मौसम की जानकारी",
          };
          setDetectedResult(finalResult);
          playPop(640);

          // Save preference
          const selectedLang = finalResult.language_code || "hi";
          try {
            localStorage.setItem("weathergpt_language", selectedLang);
            localStorage.setItem("weathergpt_authenticated", "true");
          } catch {}

          // Play greeting asynchronously in background (never block onLogin)
          if (finalResult.greeting) {
            playGreeting(finalResult.greeting, selectedLang).catch(() => {});
          }

          // Auto proceed swiftly
          setTimeout(() => {
            onLogin(selectedLang);
          }, 600);
        } catch (err) {
          console.warn("Language detection fallback:", err);
          const fallback = QUICK_LANGUAGES[1]; // Hindi
          setDetectedResult({
            language_code: fallback.code,
            language_name: fallback.label,
            confidence: 0.88,
            greeting: fallback.greeting,
          });
          try {
            localStorage.setItem("weathergpt_language", fallback.code);
            localStorage.setItem("weathergpt_authenticated", "true");
          } catch {}
          setTimeout(() => {
            onLogin(fallback.code);
          }, 600);
        } finally {
          setIsProcessing(false);
        }
      };

      recorder.start(100);
      setIsListening(true);

      // Automatically stop recording after 4.5 seconds of speech
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
          setIsListening(false);
        }
      }, 4500);

    } catch (err) {
      console.error("Mic access error:", err);
      setIsListening(false);
      setErrorMsg("Microphone restricted. Entering dashboard in Hindi...");
      try {
        localStorage.setItem("weathergpt_language", "hi");
        localStorage.setItem("weathergpt_authenticated", "true");
      } catch {}
      setTimeout(() => {
        onLogin("hi");
      }, 800);
    }
  }

  function handleQuickSelect(lang) {
    try {
      playSnick(950);
    } catch {}
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("weathergpt_language", lang.code);
        localStorage.setItem("weathergpt_authenticated", "true");
      }
    } catch {}
    if (typeof onLogin === "function") {
      onLogin(lang.code);
    }
  }

  function handleSkip() {
    try {
      playSnick(700);
    } catch {}
    let saved = "hi";
    try {
      if (typeof window !== "undefined") {
        saved = localStorage.getItem("weathergpt_language") || "hi";
        localStorage.setItem("weathergpt_authenticated", "true");
      }
    } catch {}
    if (typeof onLogin === "function") {
      onLogin(saved);
    }
  }

  return (
    <div
      className="login-screen"
      style={{
        minHeight: "100vh",
        minHeight: "100dvh",
        width: "100%",
        overflowY: "auto",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px max(32px, env(safe-area-inset-bottom, 32px))",
        boxSizing: "border-box",
      }}
    >
      <div
        className="login-content"
        style={{
          width: "100%",
          maxWidth: "440px",
          margin: "auto",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "18px",
        }}
      >
        {/* BRAND HEADER */}
        <div className="login-brand" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, #0284c7, #06b6d4)",
              display: "grid",
              placeItems: "center",
              boxShadow: "0 4px 16px rgba(6, 182, 212, 0.4)",
            }}
          >
            <MagicStar size={24} variant="Bold" style={{ color: "#ffffff" }} />
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.02em", margin: 0 }}>
            WeatherGPT
          </h1>
          <p style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", margin: 0 }}>
            Disaster Intelligence & Early Warning
          </p>
        </div>

        {/* PROMINENT PRIMARY ACTION: ENTER DASHBOARD */}
        <button
          type="button"
          onClick={handleSkip}
          onTouchEnd={(e) => {
            e.preventDefault();
            handleSkip();
          }}
          style={{
            width: "100%",
            maxWidth: "380px",
            background: "var(--primary)",
            color: "#ffffff",
            border: "none",
            borderRadius: "12px",
            padding: "14px 20px",
            fontSize: "15px",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            boxShadow: "0 4px 18px rgba(2, 132, 199, 0.4)",
            transition: "transform 0.15s ease",
            WebkitTapHighlightColor: "transparent",
            touchAction: "manipulation",
          }}
        >
          <span style={{ pointerEvents: "none" }}>Enter WeatherGPT Dashboard</span>
          <ArrowRight2 size={18} variant="Bold" style={{ pointerEvents: "none" }} />
        </button>

        {/* QUICK LANGUAGE SELECT CHIPS */}
        <div style={{ width: "100%", maxWidth: "380px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px", textAlign: "center" }}>
            Or choose your language directly:
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "8px" }}>
            {QUICK_LANGUAGES.filter((l) => l.code !== "hinglish").map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleQuickSelect(lang)}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleQuickSelect(lang);
                }}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  padding: "10px 12px",
                  color: "var(--text)",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "2px",
                  transition: "border-color 0.2s ease, background 0.2s ease",
                  minHeight: "44px",
                  WebkitTapHighlightColor: "transparent",
                  touchAction: "manipulation",
                }}
              >
                <span style={{ fontWeight: 700, fontSize: "14px", pointerEvents: "none" }}>{lang.native}</span>
                <span style={{ fontSize: "10px", color: "var(--text-muted)", pointerEvents: "none" }}>{lang.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* VOICE ONBOARDING SECTION (OPTIONAL) */}
        <div
          style={{
            width: "100%",
            maxWidth: "380px",
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid var(--border)",
            borderRadius: "14px",
            padding: "14px 16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", display: "block" }}>
              Voice Dialect Detection
            </span>
            <small style={{ fontSize: "10px", color: "var(--text-muted)" }}>
              Tap mic to speak in Hindi, Garhwali, Kumaoni, or English
            </small>
          </div>

          {/* INTERACTIVE MIC BUTTON */}
          <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
            <button
              className={`mic-button ${isListening ? "listening" : ""}`}
              onClick={startListening}
              disabled={isProcessing}
              aria-label="Speak in your dialect"
              style={{
                width: "76px",
                height: "76px",
                borderRadius: "50%",
                border: "2px solid " + (isListening ? "#ef4444" : "var(--border)"),
                background: isListening ? "rgba(239, 68, 68, 0.15)" : "var(--surface)",
                display: "grid",
                placeItems: "center",
                cursor: isProcessing ? "wait" : "pointer",
                boxShadow: isListening ? "0 0 20px rgba(239, 68, 68, 0.5)" : "0 4px 14px rgba(0, 0, 0, 0.4)",
              }}
            >
              <Microphone2
                size={34}
                variant="TwoTone"
                style={{ color: isListening ? "#ef4444" : "var(--primary)" }}
              />
            </button>
          </div>

          {/* STATUS & FEEDBACK READOUT */}
          {isListening && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
              <p style={{ margin: 0, fontSize: "12px", color: "#ef4444", fontWeight: 700 }}>
                ● Listening... speak now
              </p>
              {transcript && (
                <div
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "var(--text)",
                    maxWidth: "320px",
                  }}
                >
                  &ldquo;{transcript}&rdquo;
                </div>
              )}
            </div>
          )}

          {isProcessing && (
            <p style={{ margin: 0, fontSize: "12px", color: "var(--primary)", fontWeight: 600 }}>
              Analyzing dialect markers...
            </p>
          )}

          {detectedResult && (
            <div
              style={{
                background: "var(--surface)",
                border: "1px solid var(--primary)",
                padding: "8px 14px",
                borderRadius: "8px",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                <ShieldTick size={16} variant="TwoTone" style={{ color: "var(--primary)" }} />
                <strong style={{ fontSize: "13px", color: "var(--text)" }}>
                  Detected: {detectedResult.language_name}
                </strong>
              </div>
            </div>
          )}

          {errorMsg && (
            <p style={{ fontSize: "11px", color: "#facc15", margin: 0, textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
              <CloseCircle size={13} variant="TwoTone" />
              <span>{errorMsg}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
