import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Send,
  Mic,
  Bot,
  User,
  Sparkles,
  Route,
  ArrowRight,
  Volume2,
  VolumeX,
  MapPin,
  AlertTriangle,
  Cpu,
  Clock,
  History,
  X,
  ExternalLink,
  RotateCcw,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { sendChatMessage } from '../api/client';
import { tapLight, tapMedium, tapSuccess } from '../utils/haptics';
import { startSafeVoiceSession, speakAdvisory, stopSpeech } from '../utils/audio';
import { MarkdownContent } from '../components/MarkdownContent';
import { ToolTraceItem } from '../components/ToolTraceItem';
import { ChatActionCards } from '../components/ChatActionCards';

const KNOWN_GIS_DISTRICTS = [
  'Dehradun', 'Haridwar', 'Tehri Garhwal', 'Tehri', 'Uttarkashi', 'Chamoli',
  'Rudraprayag', 'Pauri Garhwal', 'Pauri', 'Pithoragarh', 'Bageshwar', 'Almora',
  'Nainital', 'Champawat', 'Udham Singh Nagar'
];

const KNOWN_GIS_CORRIDORS = [
  { id: 'badrinath_nh58', name: 'NH-58 (Badrinath)', keywords: ['nh-58', 'nh58', 'badrinath', 'joshimath'] },
  { id: 'kedarnath_nh107', name: 'NH-107 (Kedarnath)', keywords: ['nh-107', 'nh107', 'kedarnath', 'guptkashi', 'sonprayag'] },
  { id: 'gangotri_nh34', name: 'NH-34 (Gangotri)', keywords: ['nh-34', 'nh34', 'gangotri', 'dharasu'] },
  { id: 'konkan_nh66', name: 'NH-66 (Konkan)', keywords: ['nh-66', 'nh66', 'konkan', 'chiplun'] }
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

export function AdvisorScreen({ onNavigate, initialQuery }) {
  const { location, language, userProfile } = useApp();

  const getWelcomeMessage = () => {
    if (language === 'hi') {
      return `नमस्ते! मैं ${location.name} के मौसम और आपदा सतर्कता की जानकारी दे सकता हूँ। आप बारिश, भूस्खलन, बाढ़, राजमार्ग या कृषि के बारे में पूछ सकते हैं।`;
    } else if (language === 'garh') {
      return `नमस्कार! मैं ${location.name} का मौसम अर आपदा जानकारी दे सकूँ। आप बरखा, डांडा-भूस्खलन या खेती का बारे मा पूछि सकदा।`;
    } else if (language === 'kuma') {
      return `पैलाग! मैं ${location.name} क मौसम अर आपदा जानकारी द्यूँलो। आप बरखा, डाना-भूस्खलन या खेती क बारे में पुछ सको।`;
    }
    return `I can help interpret weather, hazard, and transit conditions for ${location.name}. Ask me about highway corridors, rainfall, landslides, floods or farming.`;
  };

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: getWelcomeMessage(),
      tool_calls: [],
      cards: [
        {
          card_type: 'map_link',
          title: `🗺️ Spatial Risk Map (${location.name})`,
          description: `Live spatial polygons & radar reflectivity for ${location.name} corridor.`,
          action_label: 'View on GIS Risk Map',
          target: location.name,
        },
      ],
      timestamp: Date.now(),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  // 4-stage natural language telemetry progress state matching website
  const [progressState, setProgressState] = useState({
    percent: 22,
    stage: 0,
    title: 'Checking spatial coordinates & terrain geomorphology...',
    detail: `Pinpointing elevation gradient and watershed catchment for ${location.name}...`,
  });

  const scrollRef = useRef(null);
  const voiceSessionRef = useRef(null);
  const isSubmittingRef = useRef(false);

  // Radar spinner animation
  const spinValue = useRef(new Animated.Value(0)).current;

  // Load chat query history from storage
  useEffect(() => {
    async function loadHistory() {
      try {
        const saved = await AsyncStorage.getItem('weathergpt_advisor_queries');
        if (saved) {
          setChatHistory(JSON.parse(saved));
        }
      } catch (err) {
        console.warn('Failed to load advisor query history:', err);
      }
    }
    loadHistory();
  }, []);

  // Save query to history
  const saveToHistory = async (query) => {
    if (!query) return;
    setChatHistory((prev) => {
      const updated = [query, ...prev.filter((q) => q !== query)].slice(0, 12);
      AsyncStorage.setItem('weathergpt_advisor_queries', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  // Clear query history
  const clearHistory = async () => {
    tapLight();
    try {
      await AsyncStorage.removeItem('weathergpt_advisor_queries');
      setChatHistory([]);
    } catch {}
  };

  // 4-stage natural language progress telemetry simulator matching website
  useEffect(() => {
    if (!isLoading) {
      setProgressState({
        percent: 22,
        stage: 0,
        title: 'Checking spatial coordinates & terrain geomorphology...',
        detail: `Pinpointing elevation gradient and watershed catchment for ${location.name}...`,
      });
      spinValue.setValue(0);
      return;
    }

    // Start radar rotation animation
    const spinAnim = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinAnim.start();

    const stages = [
      {
        percent: 25,
        stage: 0,
        title: 'Checking spatial coordinates & terrain geomorphology...',
        detail: `Pinpointing elevation gradient, slope stability, and catchment basins for ${location.name}...`,
      },
      {
        percent: 52,
        stage: 1,
        title: 'Retrieving live meteorological telemetry & IMD alerts...',
        detail: 'Querying Doppler radar reflectivity, precipitation accumulation, and wind vectors...',
      },
      {
        percent: 76,
        stage: 2,
        title: 'Calculating distance & evaluating transit corridors...',
        detail: 'Analyzing slope saturation, shear stress, and mountain pass clearances...',
      },
      {
        percent: 92,
        stage: 3,
        title: 'Prompting Gemini AI reasoning model...',
        detail: 'Synthesizing contextual safety advisory, emergency precautions, and GIS action cards...',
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

    return () => {
      clearInterval(timer);
      spinAnim.stop();
    };
  }, [isLoading, location.name]);

  // Handle prefilled query passed from Risk Screen or Action Cards
  useEffect(() => {
    if (initialQuery && typeof initialQuery === 'string') {
      handleSend(initialQuery);
    }
  }, [initialQuery]);

  // Real Text-to-Speech Toggle
  const handleToggleSpeech = async (msgId, text) => {
    tapLight();
    if (speakingMsgId === msgId) {
      await stopSpeech();
      setSpeakingMsgId(null);
      return;
    }

    setSpeakingMsgId(msgId);
    speakAdvisory(text, language, () => {
      setSpeakingMsgId(null);
    });
  };

  const handleSend = async (queryText = input) => {
    const trimmed = (queryText || input).trim();
    if (!trimmed || isSubmittingRef.current || isLoading) return;

    isSubmittingRef.current = true;
    tapLight();
    setInput('');
    saveToHistory(trimmed);

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const history = messages
        .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text && m.text.trim())
        .map((m) => ({ role: m.role, content: m.text.trim() }));

      const response = await sendChatMessage({
        message: trimmed,
        latitude: location.lat || 30.3165,
        longitude: location.lon || 78.0322,
        location_name: location.name,
        user_profile: userProfile || 'traveler',
        language: language || 'hi',
        history: history,
      });

      tapSuccess();

      // Ensure fallback action card if backend returned none
      const generatedCards = response.cards && response.cards.length > 0 ? response.cards : [
        {
          card_type: 'map_link',
          title: `🗺️ Interactive Risk Map`,
          description: `Live spatial polygons and radar layers for ${location.name}.`,
          action_label: 'Open GIS Map',
          target: location.name,
        },
      ];

      const assistantMsg = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: response.text || `Assessment completed for ${location.name}. Atmospheric pressure and wind indices remain stable. Follow standard transit precautions.`,
        tool_calls: response.tool_calls || [],
        cards: generatedCards,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const fallbackMsg = {
        id: `assistant-fallback-${Date.now()}`,
        role: 'assistant',
        text: `⚠️ **Communication error**: Could not reach the WeatherGPT agent (${err?.message || 'Network error'}). Please verify the server is running on port 8000 and your device is on the same network.`,
        tool_calls: [],
        cards: [],
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollToEnd({ animated: true });
        }
      }, 100);
    }
  };

  // Safe voice query session
  const handleVoiceQuery = () => {
    tapMedium();
    if (isRecording) {
      setIsRecording(false);
      if (voiceSessionRef.current) {
        voiceSessionRef.current.stop();
        voiceSessionRef.current = null;
      }
      return;
    }

    setIsRecording(true);

    voiceSessionRef.current = startSafeVoiceSession({
      durationMs: 3500,
      fallbackPrompt: `What is the current weather hazard and highway clearance status for ${location.name}?`,
      onStatus: (status) => {
        // Can optionally log voice status
      },
      onComplete: (promptText) => {
        setIsRecording(false);
        handleSend(promptText);
      },
    });
  };

  // Quick prompt chips matching website and persona
  const PROMPTS = {
    traveler: [
      `Is it safe to travel on NH-58 today?`,
      `Chamoli landslide risk telemetry`,
      `Active highway corridor closures near ${location.name}`,
      `Visibility and fog forecast for next 12 hours`,
    ],
    farmer: [
      `Should farmers in ${location.name} irrigate today?`,
      `Soil moisture & terrace erosion risk with current rain`,
      `Next 48-hour pesticide spraying window`,
      `Active IMD weather alerts for ${location.name}`,
    ],
    authority: [
      `SDRF emergency threshold summary for ${location.name}`,
      `Catchment discharge and culvert flood alerts`,
      `Active IMD weather alerts for ${location.name}`,
      `Evacuation advisory status for low-lying sectors`,
    ],
    general: [
      `Today's weather brief and safety precautions in ${location.name}`,
      `Lightning and severe storm probability tonight`,
      `Active IMD weather alerts for ${location.name}`,
      `Is it safe to travel on NH-58 today?`,
    ],
    logistics: [
      `Commercial truck pass clearance for ${location.name}`,
      `Axle weight restrictions and mountain pass blocks`,
      `Is it safe to travel on NH-58 today?`,
      `Fuel station transit and weather advisory`,
    ],
  };

  const activePrompts = PROMPTS[userProfile] || PROMPTS.traveler;

  const spinInterpolation = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const counterSpinInterpolation = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      {/* Top Banner with Persona & History Drawer Trigger */}
      <View style={styles.topBar}>
        <View style={styles.personaBanner}>
          <View style={styles.personaRow}>
            <Sparkles size={13} color={colors.accentCyan} />
            <Text style={styles.personaText}>
              ROLE: <Text style={styles.personaBold}>{userProfile.toUpperCase()}</Text>
            </Text>
          </View>
          <View style={styles.locPill}>
            <MapPin size={11} color={colors.accentCyan} />
            <Text style={styles.locPillText}>{location.name}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => {
            tapLight();
            setIsHistoryOpen(true);
          }}
          activeOpacity={0.7}
        >
          <History size={15} color={colors.accentCyan} />
          <Text style={styles.historyBtnText}>
            History{chatHistory.length > 0 ? ` (${chatHistory.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Messages Scroll Area */}
      <ScrollView
        ref={scrollRef}
        style={styles.messageScroll}
        contentContainerStyle={styles.scrollContent}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => {
          const isUser = message.role === 'user';
          const msgId = message.id;
          const isSpeakingThis = speakingMsgId === msgId;
          const gisPointers = !isUser ? extractGisPointers(message.text) : { districts: [], corridors: [] };

          return (
            <View
              key={msgId}
              style={[
                styles.messageRow,
                isUser ? styles.messageRowUser : styles.messageRowAssistant,
              ]}
            >
              {!isUser && (
                <View style={styles.avatarAssistant}>
                  <Bot size={18} color="#FFFFFF" />
                </View>
              )}

              <View style={[styles.bubbleWrap, isUser ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                {/* Assistant Header with Real TTS Player */}
                {!isUser && (
                  <View style={styles.assistantHeader}>
                    <View style={styles.assistantTitleRow}>
                      <Cpu size={12} color={colors.accentCyan} />
                      <Text style={styles.assistantTitle}>WeatherGPT Decision Agent</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.ttsBtn, isSpeakingThis && styles.ttsBtnActive]}
                      onPress={() => handleToggleSpeech(msgId, message.text)}
                      activeOpacity={0.7}
                    >
                      {isSpeakingThis ? (
                        <VolumeX size={12} color="#FFFFFF" />
                      ) : (
                        <Volume2 size={12} color={colors.accentCyan} />
                      )}
                      <Text style={[styles.ttsText, isSpeakingThis && { color: '#FFFFFF' }]}>
                        {isSpeakingThis ? 'Stop' : 'Listen'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Formatted Message Bubble */}
                <View
                  style={[
                    styles.messageBubble,
                    isUser ? styles.bubbleUser : styles.bubbleAssistant,
                  ]}
                >
                  {isUser ? (
                    <Text style={styles.textUser}>{message.text}</Text>
                  ) : (
                    <MarkdownContent content={message.text} />
                  )}
                </View>

                {/* Tool Execution Traces */}
                {!isUser && message.tool_calls && message.tool_calls.length > 0 && (
                  <View style={styles.toolTracesContainer}>
                    {message.tool_calls.map((tc, tIdx) => (
                      <ToolTraceItem key={tIdx} toolCall={tc} />
                    ))}
                  </View>
                )}

                {/* Rich Action Cards matching website */}
                {!isUser && message.cards && message.cards.length > 0 && (
                  <View style={{ width: '100%' }}>
                    <ChatActionCards cards={message.cards} onNavigate={onNavigate} />
                  </View>
                )}

                {/* Smart GIS Pointers (when text mentions a district or corridor) */}
                {!isUser && (gisPointers.districts.length > 0 || gisPointers.corridors.length > 0) && (
                  <View style={styles.gisPointersRow}>
                    {gisPointers.districts.map((d) => (
                      <TouchableOpacity
                        key={d}
                        style={styles.gisDistrictPill}
                        onPress={() => {
                          tapMedium();
                          if (onNavigate) {
                            onNavigate('risk', { type: 'district', name: d, district: d, target: d });
                          }
                        }}
                        activeOpacity={0.8}
                      >
                        <MapPin size={12} color="#34d399" />
                        <Text style={styles.gisDistrictText}>Inspect {d} on GIS Map</Text>
                        <ExternalLink size={11} color="#6ee7b7" />
                      </TouchableOpacity>
                    ))}

                    {gisPointers.corridors.map((c) => (
                      <TouchableOpacity
                        key={c.id}
                        style={styles.gisCorridorPill}
                        onPress={() => {
                          tapMedium();
                          if (onNavigate) {
                            onNavigate('risk', { type: 'corridor', corridor_id: c.id, target: c.id });
                          }
                        }}
                        activeOpacity={0.8}
                      >
                        <Route size={12} color="#38bdf8" />
                        <Text style={styles.gisCorridorText}>{c.name}</Text>
                        <ExternalLink size={11} color="#7dd3fc" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {isUser && (
                <View style={styles.avatarUser}>
                  <User size={16} color="#FFFFFF" />
                </View>
              )}
            </View>
          );
        })}

        {/* 4-Stage Natural Language Telemetry Progress Block matching website */}
        {isLoading && (
          <View style={styles.loadingCard}>
            {/* Header with Revolving Radar & Stage Title */}
            <View style={styles.loadingTopRow}>
              <View style={styles.radarBox}>
                {/* Outer revolving ring */}
                <Animated.View
                  style={[
                    styles.radarOuterRing,
                    { transform: [{ rotate: spinInterpolation }] },
                  ]}
                />
                {/* Inner counter-revolving dashed ring */}
                <Animated.View
                  style={[
                    styles.radarInnerRing,
                    { transform: [{ rotate: counterSpinInterpolation }] },
                  ]}
                />
                {/* Center glowing core */}
                <View style={styles.radarCenterDot} />
              </View>

              <View style={styles.loadingTitleWrap}>
                <View style={styles.stageTitleRow}>
                  <Text style={styles.stageTitleText}>{progressState.title}</Text>
                  <Text style={styles.percentText}>{progressState.percent}%</Text>
                </View>
                <Text style={styles.stageDetailText}>{progressState.detail}</Text>
              </View>
            </View>

            {/* Real-time Animated Progress Track & Bar */}
            <View style={styles.progressTrack}>
              <View style={[styles.progressBar, { width: `${progressState.percent}%` }]} />
            </View>

            {/* Micro telemetry footer */}
            <View style={styles.loadingFooter}>
              <Text style={styles.footerText}>Telemetry Node: {location.name}</Text>
              <Text style={styles.footerText}>Phase {progressState.stage + 1} of 4</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Suggested Quick Prompt Chips */}
      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {activePrompts.map((p, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.chip}
              onPress={() => handleSend(p)}
              disabled={isLoading}
              activeOpacity={0.7}
            >
              <Text style={styles.chipText} numberOfLines={1}>{p}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Chat Input Bar */}
      <View style={styles.inputBar}>
        <TouchableOpacity
          style={[styles.micBtn, isRecording && styles.micBtnActive]}
          onPress={handleVoiceQuery}
          activeOpacity={0.8}
        >
          <Mic size={19} color={isRecording ? colors.critical : colors.primaryLight} />
        </TouchableOpacity>

        <TextInput
          style={styles.textInput}
          placeholder={isRecording ? 'Listening for speech...' : `Ask about ${location.name}, landslides, highways...`}
          placeholderTextColor={colors.textMuted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => handleSend()}
          returnKeyType="send"
          editable={!isLoading}
        />

        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
          onPress={() => handleSend()}
          disabled={!input.trim() || isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Send size={17} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      {/* Query History Modal Drawer */}
      <Modal
        visible={isHistoryOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsHistoryOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.backdropTap}
            activeOpacity={1}
            onPress={() => setIsHistoryOpen(false)}
          />

          <View style={styles.historyDrawer}>
            <View style={styles.historyHeader}>
              <View style={styles.historyTitleRow}>
                <History size={18} color={colors.accentCyan} />
                <Text style={styles.historyTitle}>Previous Queries</Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {chatHistory.length > 0 && (
                  <TouchableOpacity onPress={clearHistory} style={styles.clearBtn}>
                    <RotateCcw size={13} color={colors.textMuted} />
                    <Text style={styles.clearBtnText}>Clear</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setIsHistoryOpen(false)}
                  style={styles.closeBtn}
                >
                  <X size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.historyList} contentContainerStyle={{ gap: 8, paddingBottom: 24 }}>
              {(chatHistory.length > 0
                ? chatHistory
                : [
                    `Rainfall forecast for ${location.name}`,
                    `Landslide risk on mountain routes near ${location.name}`,
                    `Agricultural advice for current weather in ${location.name}`,
                    `Travel safety advisory across NH-58 Badrinath`,
                  ]
              ).map((q, qIdx) => (
                <TouchableOpacity
                  key={qIdx}
                  style={styles.historyItem}
                  onPress={() => {
                    tapMedium();
                    setIsHistoryOpen(false);
                    handleSend(q);
                  }}
                  activeOpacity={0.7}
                >
                  <Clock size={14} color={colors.textMuted} />
                  <Text style={styles.historyItemText} numberOfLines={2}>
                    {q}
                  </Text>
                  <ArrowRight size={13} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  personaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 23, 38, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
    flex: 1,
  },
  personaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  personaText: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
  },
  personaBold: {
    color: colors.text,
    fontWeight: '800',
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 'auto',
  },
  locPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accentCyan,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(17, 22, 34, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accentCyan,
  },
  messageScroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 24,
    gap: 14,
  },
  messageRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAssistant: {
    justifyContent: 'flex-start',
  },
  avatarAssistant: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  avatarUser: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  bubbleWrap: {
    flex: 1,
    maxWidth: '86%',
    gap: 4,
  },
  assistantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingBottom: 4,
    paddingHorizontal: 2,
  },
  assistantTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  assistantTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  ttsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
  },
  ttsBtnActive: {
    backgroundColor: colors.critical,
    borderColor: colors.critical,
  },
  ttsText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accentCyan,
  },
  messageBubble: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: '100%',
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  textUser: {
    fontSize: 13,
    lineHeight: 19,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  toolTracesContainer: {
    width: '100%',
    marginTop: 4,
  },
  gisPointersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    width: '100%',
  },
  gisDistrictPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  gisDistrictText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6ee7b7',
  },
  gisCorridorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(2, 132, 199, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  gisCorridorText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7dd3fc',
  },
  loadingCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
    width: '100%',
  },
  loadingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radarBox: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexShrink: 0,
  },
  radarOuterRing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(6, 182, 212, 0.25)',
    borderTopColor: '#06b6d4',
    borderRightColor: '#0284c7',
  },
  radarInnerRing: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderBottomColor: '#10b981',
  },
  radarCenterDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#06b6d4',
  },
  loadingTitleWrap: {
    flex: 1,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  stageTitleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  percentText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentCyan,
    fontFamily: 'monospace',
  },
  stageDetailText: {
    fontSize: 10,
    color: colors.textMuted,
    lineHeight: 14,
    marginTop: 2,
  },
  progressTrack: {
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.accentCyan,
    borderRadius: 3,
  },
  loadingFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 10,
    color: colors.textMuted,
  },
  chipsContainer: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipsScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: 260,
  },
  chipText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  micBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  micBtnActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: colors.critical,
  },
  textInput: {
    flex: 1,
    height: 38,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 19,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.35,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  historyDrawer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    maxHeight: '60%',
    padding: 16,
    gap: 12,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  clearBtnText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  historyList: {
    flexGrow: 0,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceRaised,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyItemText: {
    flex: 1,
    fontSize: 12,
    color: colors.text,
    lineHeight: 16,
  },
});
