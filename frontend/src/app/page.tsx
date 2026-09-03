'use client';

import React, { useState, useEffect } from 'react';
import { Header } from '@/components/Navigation/Header';
import { BottomNav, ActiveTab } from '@/components/Navigation/BottomNav';
import { VoiceOnboarding } from '@/components/Onboarding/VoiceOnboarding';
import { CurrentWeatherCard } from '@/components/Home/CurrentWeatherCard';
import { RiskBanner } from '@/components/Home/RiskBanner';
import { HourlyForecast } from '@/components/Home/HourlyForecast';
import { ActiveAdvisories } from '@/components/Home/ActiveAdvisories';
import { QuickActions } from '@/components/Home/QuickActions';
import { ChatContainer } from '@/components/Chat/ChatContainer';
import { RiskMap } from '@/components/Map/RiskMap';
import { AlertsView } from '@/components/Alerts/AlertsView';
import { UTTARAKHAND_DISTRICTS, SUPPORTED_LANGUAGES } from '@/lib/constants';
import { DistrictInfo, UserProfile, NormalizedWeather, HourlyForecastItem, RiskAssessment, ChatMessage } from '@/lib/types';
import { fetchFullWeather, fetchRiskAssessment, sendChatMessage } from '@/lib/api';

export default function Home() {
  // App Navigation & Persona State
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [currentDistrict, setCurrentDistrict] = useState<DistrictInfo>(UTTARAKHAND_DISTRICTS[0]);
  const [currentLanguage, setCurrentLanguage] = useState<string>('en');
  const [userProfile, setUserProfile] = useState<UserProfile>('general');
  const [isVoiceOnboardingOpen, setIsVoiceOnboardingOpen] = useState<boolean>(true); // Voice-first initial launch!
  const [isSimulatingSurge, setIsSimulatingSurge] = useState<boolean>(false);

  // Weather & Risk Telemetry State
  const [weather, setWeather] = useState<NormalizedWeather | null>(null);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecastItem[]>([]);
  const [riskAssessment, setRiskAssessment] = useState<RiskAssessment | null>(null);
  const [isLoadingTelemetry, setIsLoadingTelemetry] = useState<boolean>(true);

  // Chat Agent State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  // Initial welcome greeting when language changes or first load
  useEffect(() => {
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0];
    const isHi = currentLanguage === 'hi';
    const isMr = currentLanguage === 'mr';

    let initialText = `${langObj.greeting}\n\nI am connected to live IMD & Open-Meteo telemetry and the deterministic risk engine for Uttarakhand (13 districts). You can ask me about flash floods, landslides, weather forecasts, or ask me to show you the GIS Risk Map.`;
    if (isHi) {
      initialText = `${langObj.greeting}\n\nमैं उत्तराखंड के सभी 13 जिलों के लिए भारत मौसम विज्ञान विभाग (IMD) और लाइव मौसम टेलीमेट्री से जुड़ा हुआ हूँ। आप मुझसे भारी बारिश, अचानक बाढ़ (Flash Flood), भूस्खलन, मौसम पूर्वानुमान के बारे में पूछ सकते हैं या 3D आपदा मानचित्र देखने को कह सकते हैं।`;
    } else if (isMr) {
      initialText = `${langObj.greeting}\n\nमी उत्तराखंडच्या सर्व १३ जिल्ह्यांसाठी भारतीय हवामान विभाग (IMD) आणि थेट हवामान डेटाशी जोडलेला आहे. तुम्ही मला पाऊस, पूर, दरड कोसळणे किंवा हवामान अंदाजाबद्दल विचारू शकता.`;
    }

    const initialGreeting: ChatMessage = {
      id: 'msg-init',
      role: 'assistant',
      content: initialText,
      timestamp: new Date().toISOString(),
      cards: [
        {
          card_type: 'map_link',
          title: isHi ? '🗺️ 3D आपदा मानचित्र' : '🗺️ Spatial Risk Map',
          content: { zones: 13 },
          action_label: isHi ? '13 जिलों के क्षेत्र देखें' : 'View 13 District Zones',
          action_target: '/map',
        },
      ],
    };
    setChatMessages([initialGreeting]);
  }, [currentLanguage]);

  // Fetch weather & risk whenever currentDistrict changes
  useEffect(() => {
    let isCurrent = true;

    async function loadData() {
      setIsLoadingTelemetry(true);
      try {
        const weatherData = await fetchFullWeather(currentDistrict.lat, currentDistrict.lon);
        const riskData = await fetchRiskAssessment(
          currentDistrict.lat,
          currentDistrict.lon,
          currentDistrict.landslide_prone ? 'landslide' : 'flood'
        );

        if (isCurrent) {
          setWeather(weatherData.current);
          setHourlyForecast(weatherData.hourly_forecast || []);
          setRiskAssessment(riskData);
        }
      } catch (err) {
        console.error('Telemetry fetch error:', err);
      } finally {
        if (isCurrent) setIsLoadingTelemetry(false);
      }
    }

    loadData();

    return () => {
      isCurrent = false;
    };
  }, [currentDistrict]);

  // Handle Voice Onboarding selection
  const handleLanguageSelected = (langCode: string, greeting?: string) => {
    setCurrentLanguage(langCode);
    if (greeting) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `lang-update-${Date.now()}`,
          role: 'assistant',
          content: `${greeting}\n\nLanguage preferences updated. How can I assist you with Uttarakhand weather intelligence today?`,
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  };

  // Handle Sending Chat Messages to the Agent
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const history = chatMessages.map((m) => ({ role: m.role, content: m.content }));
      const response = await sendChatMessage({
        message: text,
        latitude: currentDistrict.lat,
        longitude: currentDistrict.lon,
        location_name: currentDistrict.name,
        user_profile: userProfile,
        language: currentLanguage,
        history,
      });

      const assistantMsg: ChatMessage = {
        id: `agent-${Date.now()}`,
        role: 'assistant',
        content: response.text,
        timestamp: new Date().toISOString(),
        tool_calls: response.tool_calls,
        cards: response.cards,
        navigation_action: response.navigation_action,
      };

      setChatMessages((prev) => [...prev, assistantMsg]);

      // If agent triggers app navigation (e.g. "navigate_app screen=risk_map")
      if (response.navigation_action?.screen === 'risk_map') {
        setActiveTab('map');
      } else if (response.navigation_action?.screen === 'alerts') {
        setActiveTab('alerts');
      }
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Quick Action: Query about specific district from Map
  const handleAskAboutDistrict = (districtName: string, hazard: string) => {
    setActiveTab('chat');
    handleSendMessage(`What is the active ${hazard} risk assessment and civil advisory for ${districtName}?`);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Global Header */}
      <Header
        currentDistrict={currentDistrict}
        onDistrictChange={setCurrentDistrict}
        currentLanguage={currentLanguage}
        onLanguageChange={setCurrentLanguage}
        onOpenVoiceOnboarding={() => setIsVoiceOnboardingOpen(true)}
        userProfile={userProfile}
        onProfileChange={setUserProfile}
      />

      {/* Main Content Area based on activeTab */}
      <div style={{ flex: 1, paddingBottom: '70px' }}>
        {activeTab === 'home' && (
          <div style={{ maxWidth: '800px', margin: '0 auto', padding: '16px' }}>
            <CurrentWeatherCard
              weather={weather}
              district={currentDistrict}
              isLoading={isLoadingTelemetry}
              currentLanguage={currentLanguage}
            />

            <RiskBanner
              assessment={riskAssessment}
              onOpenMap={() => setActiveTab('map')}
              districtName={currentDistrict.name}
            />

            <HourlyForecast forecast={hourlyForecast} />

            <ActiveAdvisories
              userProfile={userProfile}
              assessment={riskAssessment}
              districtName={currentDistrict.name}
              lat={currentDistrict.lat}
              lon={currentDistrict.lon}
            />

            <QuickActions
              onOpenChat={(prompt) => {
                setActiveTab('chat');
                if (prompt) handleSendMessage(prompt);
              }}
              onOpenMap={() => setActiveTab('map')}
              onSimulateSurge={() => setIsSimulatingSurge(!isSimulatingSurge)}
              isSimulating={isSimulatingSurge}
              onOpenVoice={() => setIsVoiceOnboardingOpen(true)}
              currentLanguage={currentLanguage}
            />
          </div>
        )}

        {activeTab === 'chat' && (
          <ChatContainer
            messages={chatMessages}
            isLoading={isChatLoading}
            onSendMessage={handleSendMessage}
            onNavigate={(screen) => {
              if (screen === 'map') setActiveTab('map');
              if (screen === 'alerts') setActiveTab('alerts');
            }}
            currentDistrict={currentDistrict}
            userProfile={userProfile}
            currentLanguage={currentLanguage}
            onVoiceTrigger={() => setIsVoiceOnboardingOpen(true)}
          />
        )}

        {activeTab === 'map' && (
          <RiskMap
            onAskAboutDistrict={handleAskAboutDistrict}
            currentDistrict={currentDistrict}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            isSimulating={isSimulatingSurge}
            onOpenMap={() => setActiveTab('map')}
          />
        )}
      </div>

      {/* Bottom Nav Bar */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeAlertCount={isSimulatingSurge ? 4 : 2}
        currentLanguage={currentLanguage}
      />

      {/* Voice-First Onboarding Modal */}
      <VoiceOnboarding
        isOpen={isVoiceOnboardingOpen}
        onClose={() => setIsVoiceOnboardingOpen(false)}
        onLanguageSelected={handleLanguageSelected}
      />
    </div>
  );
}
