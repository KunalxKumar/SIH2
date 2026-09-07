'use client';
import { useState, useEffect, useRef } from "react";
import { Cpu, MessageText, Microphone2, Send2 } from "iconsax-react";
import { Volume2, VolumeX, Loader2, Map, Route, ExternalLink } from "lucide-react";
import { playSnick, playPop } from "../../utils/sound";
import { sendChatMessage, synthesizeSpeech } from "../../lib/api";
import { MarkdownContent } from "../../components/Chat/MarkdownContent";
import { ChatActionCards } from "../../components/Chat/ChatActionCards";
import { ToolTraceItem } from "../../components/Chat/ToolTraceItem";

const KNOWN_GIS_DISTRICTS = [
  "Dehradun", "Haridwar", "Tehri Garhwal", "Tehri", "Uttarkashi", "Chamoli",
  "Rudraprayag", "Pauri Garhwal", "Pauri", "Pithoragarh", "Bageshwar", "Almora",
  "Nainital", "Champawat", "Udham Singh Nagar"
];

const KNOWN_GIS_CORRIDORS = [
  { id: "badrinath_nh58", name: "NH-58 (Badrinath)", keywords: ["nh-58", "nh58", "badrinath", "joshimath"] },
  { id: "kedarnath_nh107", name: "NH-107 (Kedarnath)", keywords: ["nh-107", "nh107", "kedarnath", "guptkashi", "sonprayag"] },
  { id: "gangotri_nh34", name: "NH-34 (Gangotri)", keywords: ["nh-34", "nh34", "gangotri", "dharasu"] },
  { id: "konkan_nh66", name: "NH-66 (Konkan)", keywords: ["nh-66", "nh66", "konkan", "chiplun"] }
];

function extractGisPointers(text) {
  if (!text) return { districts: [], corridors: [] };
  const lower = text.toLowerCase();

  const districts = KNOWN_GIS_DISTRICTS.filter((d) => lower.includes(d.toLowerCase()));
  const uniqueDistricts = Array.from(new Set(districts));

  const corridors = KNOWN_GIS_CORRIDORS.filter((c) =>
    c.keywords.some((kw) => lower.includes(kw))
  );

  return { districts: uniqueDistricts.slice(0, 3), corridors: corridors.slice(0, 2) };
}

export function AIAdvisorPage({
  location,
  isHistoryOpen,
  setIsHistoryOpen,
  language = "hi",
  userProfile = "traveler",
  onNavigate,
  initialPrompt,
  clearInitialPrompt,
}) {
  const [messages, setMessages] = useState([
    {
      id: "initial-welcome",
      role: "assistant",
      text:
        language === "hi"
          ? `नमस्ते! मैं ${location.name} के मौसम और आपदा सतर्कता की जानकारी दे सकता हूँ। आप बारिश, भूस्खलन, बाढ़ या कृषि के बारे में पूछ सकते हैं।`
          : language === "garh"
          ? `नमस्कार! मैं ${location.name} का मौसम अर आपदा जानकारी दे सकूँ। आप बरखा, डांडा-भूस्खलन या खेती का बारे मा पूछि सकदा।`
          : language === "kuma"
          ? `पैलाग! मैं ${location.name} क मौसम अर आपदा जानकारी द्यूँलो। आप बरखा, डाना-भूस्खलन या खेती क बारे में पुछ सको।`
          : `I can help interpret weather, hazard, and transit conditions for ${location.name}. Ask me about highway corridors, rainfall, landslides, floods or farming.`,
      tool_calls: [],
      cards: [],
      timestamp: Date.now(),
    },
  ]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const isSubmittingRef = useRef(false);
  const activeAudioRef = useRef(null);
  const activeAudioUrlRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Unmount cleanup to stop playing audio and release blob URLs
  useEffect(() => {
    return () => {
      if (activeAudioRef.current) {
        try {
          activeAudioRef.current.pause();
        } catch {}
        activeAudioRef.current = null;
      }
      if (activeAudioUrlRef.current) {
        try {
          URL.revokeObjectURL(activeAudioUrlRef.current);
        } catch {}
        activeAudioUrlRef.current = null;
      }
    };
  }, []);

  const [progressState, setProgressState] = useState({
    percent: 22,
    stage: 0,
    title: "Checking spatial coordinates & terrain geomorphology...",
    detail: `Pinpointing elevation gradient and watershed catchment for ${location.name}...`,
  });

  const [chatHistory, setChatHistory] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("weathergpt_advisor_queries");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Real-time natural language progress updates
  useEffect(() => {
    if (!isLoading) {
      setProgressState({
        percent: 22,
        stage: 0,
        title: "Checking spatial coordinates & terrain geomorphology...",
        detail: `Pinpointing elevation gradient and watershed catchment for ${location.name}...`,
      });
      return;
    }

    const stages = [
      {
        percent: 25,
        stage: 0,
        title: "Checking spatial coordinates & terrain geomorphology...",
        detail: `Pinpointing elevation gradient, slope stability, and catchment basins for ${location.name}...`,
      },
      {
        percent: 52,
        stage: 1,
        title: "Retrieving live meteorological telemetry & IMD alerts...",
        detail: "Querying Doppler radar reflectivity, precipitation accumulation, and wind vectors...",
      },
      {
        percent: 76,
        stage: 2,
        title: "Calculating distance & evaluating transit corridors...",
        detail: "Analyzing slope saturation, shear stress, and mountain pass clearances...",
      },
      {
        percent: 92,
        stage: 3,
        title: "Prompting Gemini AI reasoning model...",
        detail: "Synthesizing contextual safety advisory, emergency precautions, and GIS action cards...",
      },
    ];

    let currentStage = 0;
    setProgressState(stages[0]);

    const timer = setInterval(() => {
      currentStage++;
      if (currentStage < stages.length) {
        setProgressState(stages[currentStage]);
      } else {
        setProgressState((prev) => ({
          ...prev,
          percent: Math.min(prev.percent + 1, 96),
        }));
      }
    }, 1300);

    return () => clearInterval(timer);
  }, [isLoading, location.name]);

  // Auto-scroll on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, progressState.stage]);

  // Handle auto-query from other sections (Map Drawer, Agriculture, Alerts)
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSend(initialPrompt.trim());
      if (typeof clearInitialPrompt === "function") {
        clearInitialPrompt();
      }
    }
  }, [initialPrompt]);

  async function handleSend(textToSend) {
    if (isSubmittingRef.current || isLoading) return;
    const query = (textToSend || input).trim();
    if (!query) return;

    isSubmittingRef.current = true;
    playSnick(1100);
    setInput("");

    setChatHistory((prev) => {
      const updated = [query, ...prev.filter((q) => q !== query)].slice(0, 10);
      try {
        localStorage.setItem("weathergpt_advisor_queries", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    const userMsgId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMessages((current) => {
      const last = current[current.length - 1];
      if (last && last.role === "user" && last.text.trim() === query && (Date.now() - (last.timestamp || 0) < 3000)) {
        return current;
      }
      return [
        ...current,
        { id: userMsgId, role: "user", text: query, timestamp: Date.now() },
      ];
    });
    setIsLoading(true);

    try {
      const history = messages
        .filter((m) => (m.role === "user" || m.role === "assistant") && m.text && m.text.trim())
        .map((m) => ({ role: m.role, content: m.text.trim() }));
      const activeProfile = userProfile || (typeof window !== "undefined" ? localStorage.getItem("weathergpt_user_profile") : null) || "traveler";
      const res = await sendChatMessage({
        message: query,
        latitude: location.lat || 30.3165,
        longitude: location.lon || 78.0322,
        location_name: location.name,
        user_profile: activeProfile,
        history,
        language: language || "hi",
      });
      playPop(740);

      const assistantMsgId = `assistant-${Date.now()}`;
      setMessages((current) => [
        ...current,
        {
          id: assistantMsgId,
          role: "assistant",
          text: res.text || `Assessment completed for ${location.name}.`,
          tool_calls: res.tool_calls || [],
          cards: res.cards || [],
          navigation_action: res.navigation_action || null,
          timestamp: Date.now(),
        },
      ]);
    } catch (err) {
      console.warn("[AIAdvisor] Chat request error:", err);
      setMessages((current) => [
        ...current,
        {
          id: `assistant-fallback-${Date.now()}`,
          role: "assistant",
          text: `⚠️ Communication error: Could not reach the WeatherGPT agent (${err?.message || 'Network error'}). Please ensure the FastAPI backend server is running on http://localhost:8000 and your Gemini API key is configured.`,
          tool_calls: [],
          cards: [],
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  }

  const handlePlaySpeech = async (msgId, text) => {
    // Helper to cleanup active audio playback and revoke URL
    const stopActiveAudio = () => {
      if (activeAudioRef.current) {
        try {
          activeAudioRef.current.pause();
        } catch {}
        activeAudioRef.current = null;
      }
      if (activeAudioUrlRef.current) {
        try {
          URL.revokeObjectURL(activeAudioUrlRef.current);
        } catch {}
        activeAudioUrlRef.current = null;
      }
    };

    if (speakingMsgId === msgId) {
      stopActiveAudio();
      setSpeakingMsgId(null);
      return;
    }

    stopActiveAudio();

    try {
      setIsSynthesizing(true);
      setSpeakingMsgId(msgId);
      // Strip markdown symbols for clean speech synthesis
      const cleanText = text.replace(/[*#`_\[\]()]/g, "").slice(0, 450);
      const audioBlob = await synthesizeSpeech(cleanText, language || "hi");
      if (!audioBlob) {
        setSpeakingMsgId(null);
        setIsSynthesizing(false);
        return;
      }
      const audioUrl = URL.createObjectURL(audioBlob);
      activeAudioUrlRef.current = audioUrl;
      const audio = new Audio(audioUrl);
      activeAudioRef.current = audio;
      setIsSynthesizing(false);

      const cleanupEnded = () => {
        setSpeakingMsgId(null);
        stopActiveAudio();
      };

      audio.onended = cleanupEnded;
      audio.onerror = cleanupEnded;
      await audio.play();
    } catch (e) {
      console.warn("[AIAdvisor] Speech playback error:", e);
      setSpeakingMsgId(null);
      setIsSynthesizing(false);
      stopActiveAudio();
    }
  };

  function handleVoiceInput() {
    if (typeof window === "undefined") return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser. Please type your query.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === "en" ? "en-IN" : "hi-IN";
      recognition.interimResults = false;
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInput(transcript);
        }
      };
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }

  const prompts = [
    `Is it safe to travel on NH-58 today?`,
    `Chamoli landslide risk telemetry`,
    `Should farmers in ${location.name} irrigate today?`,
    `Active IMD weather alerts for ${location.name}`,
  ];

  return (
    <div className="page ai-page">
      {/* INTRO */}
      <div className="intro intro-desktop-only">
        <div>
          <small>DECISION SUPPORT & CONTEXTUAL ADVISORY</small>
          <h1>AI Advisor</h1>
          <p>
            Ask natural-language questions grounded in live meteorological telemetry, IMD warnings, and GIS layers.
          </p>
        </div>

        <div className="ai-location">
          <Cpu size={16} variant="TwoTone" />
          {location.name} · LIVE TELEMETRY
        </div>
      </div>

      {/* PREVIOUS CHATS DRAWER & OVERLAY */}
      <div
        className={`chat-history-overlay ${isHistoryOpen ? "show" : ""}`}
        onClick={() => setIsHistoryOpen(false)}
      />
      <aside className={`card chat-history ${isHistoryOpen ? "open" : ""}`}>
        <div className="history-head">
          <h3>Previous Queries</h3>
        </div>
        <div className="history-list">
          {(chatHistory.length > 0
            ? chatHistory
            : [
                `Rainfall forecast for ${location.name}`,
                `Landslide risk on mountain routes near ${location.name}`,
                `Agricultural advice for current weather in ${location.name}`,
                `Travel safety advisory across NH-58 Badrinath`,
              ]
          ).map((chat, i) => (
            <button
              key={chat + i}
              className="history-item"
              onClick={() => {
                playSnick(900);
                setIsHistoryOpen(false);
                handleSend(chat);
              }}
            >
              <MessageText size={16} variant="TwoTone" />
              <span>{chat}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* MAIN CHAT CONVERSATION CONTAINER */}
      <div className="ai-layout">
        <section className="card chat">
          <div className="chat-head">
            <div className="ai-icon big">
              <Cpu size={22} variant="TwoTone" />
            </div>

            <div>
              <b>WeatherGPT Contextual Advisor</b>
              <span>Telemetry Node: {location.name}</span>
            </div>

            <em>{isLoading ? "Synthesizing GIS Telemetry..." : "Operational"}</em>
          </div>

          {/* MESSAGES LIST */}
          <div className="messages">
            {messages.map((message, index) => {
              const isUser = message.role === "user";
              const msgId = message.id || `msg-${index}`;
              const gisPointers = !isUser ? extractGisPointers(message.text) : { districts: [], corridors: [] };

              return (
                <div className={`message ${message.role}`} key={msgId} style={{ width: '100%', maxWidth: '100%' }}>
                  <div className="msg-avatar">
                    {isUser ? (
                      "You"
                    ) : (
                      <Cpu size={16} variant="TwoTone" />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    {/* Header info for Assistant */}
                    {!isUser && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '6px',
                          fontSize: '0.74rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>WeatherGPT Decision Agent</span>
                        <button
                          type="button"
                          onClick={() => handlePlaySpeech(msgId, message.text)}
                          title={speakingMsgId === msgId ? "Stop speech playback" : "Listen to advisory"}
                          style={{
                            background: speakingMsgId === msgId ? 'rgba(6, 182, 212, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid ' + (speakingMsgId === msgId ? 'var(--accent-cyan)' : 'var(--border)'),
                            borderRadius: '6px',
                            padding: '3px 8px',
                            color: speakingMsgId === msgId ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {speakingMsgId === msgId && isSynthesizing ? (
                            <>
                              <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                              <span>Loading Voice...</span>
                            </>
                          ) : speakingMsgId === msgId ? (
                            <>
                              <VolumeX size={12} />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 size={12} />
                              <span>🔊 Listen</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Formatted Message Bubble with Markdown Content */}
                    <div
                      className="message-bubble"
                      style={{
                        background: isUser ? 'var(--primary)' : 'var(--surface-muted)',
                        border: '1px solid var(--border)',
                        borderRadius: isUser
                          ? 'var(--radius-md) var(--radius-sm) var(--radius-md) var(--radius-md)'
                          : 'var(--radius-sm) var(--radius-md) var(--radius-md) var(--radius-md)',
                        padding: '14px 18px',
                        color: isUser ? 'var(--text-inverse)' : 'var(--text)',
                        boxShadow: isUser ? '0 4px 14px rgba(2, 132, 199, 0.25)' : 'none',
                      }}
                    >
                      {isUser ? (
                        <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                          {message.text}
                        </p>
                      ) : (
                        <MarkdownContent content={message.text} />
                      )}
                    </div>

                    {/* Tool Execution Traces */}
                    {!isUser && message.tool_calls && message.tool_calls.length > 0 && (
                      <div style={{ marginTop: '8px' }}>
                        {message.tool_calls.map((tc, tIdx) => (
                          <ToolTraceItem key={tIdx} toolCall={tc} />
                        ))}
                      </div>
                    )}

                    {/* Action Cards with Pointers */}
                    {!isUser && message.cards && message.cards.length > 0 && (
                      <ChatActionCards cards={message.cards} onNavigate={onNavigate || (() => {})} />
                    )}

                    {/* Smart GIS Pointers (when data mentions a district or corridor) */}
                    {!isUser && (!message.cards || message.cards.length === 0) && (gisPointers.districts.length > 0 || gisPointers.corridors.length > 0) && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {gisPointers.districts.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => onNavigate && onNavigate('risk', { type: 'district', name: d, district: d })}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: 'rgba(16, 185, 129, 0.15)',
                              border: '1px solid rgba(16, 185, 129, 0.4)',
                              borderRadius: '8px',
                              padding: '6px 12px',
                              color: '#6ee7b7',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 0 10px rgba(16, 185, 129, 0.2)',
                            }}
                          >
                            <Map size={14} color="#34d399" />
                            <span>Inspect {d} on GIS Map</span>
                            <ExternalLink size={12} />
                          </button>
                        ))}
                        {gisPointers.corridors.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onNavigate && onNavigate('risk', { type: 'corridor', corridor_id: c.id })}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: 'rgba(2, 132, 199, 0.18)',
                              border: '1px solid rgba(56, 189, 248, 0.4)',
                              borderRadius: '8px',
                              padding: '6px 12px',
                              color: '#7dd3fc',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Route size={14} color="#38bdf8" />
                            <span>{c.name}</span>
                            <ExternalLink size={12} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="message assistant" style={{ width: '100%' }}>
                <div className="msg-avatar">
                  <Cpu size={16} variant="TwoTone" />
                </div>
                <div
                  className="message-bubble"
                  style={{
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm) var(--radius-md) var(--radius-md) var(--radius-md)',
                    padding: '16px 20px',
                    width: '100%',
                    maxWidth: '560px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
                  }}
                >
                  {/* Header with Revolving Radar & Natural Language Stage Title */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      style={{
                        position: 'relative',
                        width: '34px',
                        height: '34px',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {/* Outer revolving ring */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: '50%',
                          border: '2px solid rgba(6, 182, 212, 0.25)',
                          borderTopColor: '#06b6d4',
                          borderRightColor: '#0284c7',
                          animation: 'spin 1.2s linear infinite',
                        }}
                      />
                      {/* Inner counter-revolving ring */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: '4px',
                          borderRadius: '50%',
                          border: '1.5px dashed rgba(16, 185, 129, 0.35)',
                          borderBottomColor: '#10b981',
                          animation: 'spin 2s linear infinite reverse',
                        }}
                      />
                      {/* Center pulsing core */}
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#06b6d4',
                          boxShadow: '0 0 10px #06b6d4',
                        }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text)' }}>
                          {progressState.title}
                        </span>
                        <span style={{ fontSize: '0.80rem', fontWeight: 700, color: 'var(--accent-cyan)', fontFamily: 'monospace' }}>
                          {progressState.percent}%
                        </span>
                      </div>
                      <p style={{ margin: '3px 0 0 0', fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                        {progressState.detail}
                      </p>
                    </div>
                  </div>

                  {/* Real-time Animated Progress Track & Bar */}
                  <div
                    style={{
                      position: 'relative',
                      height: '6px',
                      borderRadius: '3px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      overflow: 'hidden',
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${progressState.percent}%`,
                        background: 'linear-gradient(90deg, #0284c7, #06b6d4, #10b981)',
                        borderRadius: '3px',
                        transition: 'width 0.4s ease-out',
                        boxShadow: '0 0 12px rgba(6, 182, 212, 0.5)',
                      }}
                    />
                  </div>

                  {/* Micro telemetry footer */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.70rem', color: 'var(--text-muted)' }}>
                    <span>Telemetry Node: {location.name}</span>
                    <span>Phase {progressState.stage + 1} of 4</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* QUICK PROMPTS */}
          <div className="prompts">
            {prompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  if (!isSubmittingRef.current && !isLoading) {
                    handleSend(prompt);
                  }
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* CHAT INPUT */}
          <form
            className="chat-input"
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isSubmittingRef.current && !isLoading && input.trim()) {
                handleSend();
              }
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isSubmittingRef.current && !isLoading && input.trim()) {
                    handleSend();
                  }
                }
              }}
              placeholder={isListening ? "Listening... speak now" : `Ask WeatherGPT about ${location.name}, landslides, floods, or highways...`}
            />
            <button
              type="button"
              aria-label="Record voice prompt"
              onClick={handleVoiceInput}
              style={{ color: isListening ? "var(--primary)" : "inherit" }}
            >
              <Microphone2 size={18} variant="TwoTone" />
            </button>
            <button
              className="send"
              type="submit"
              aria-label="Send message"
              disabled={isLoading || !input.trim()}
            >
              <Send2 size={18} variant="TwoTone" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
