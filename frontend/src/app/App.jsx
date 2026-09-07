'use client';
import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AppLayout } from "../components/layout/AppLayout";
import { LoginPage } from "../features/auth/LoginPage";
import { OverviewPage } from "../features/overview/OverviewPage";
import { RiskPage } from "../features/risk/RiskPage";
import { AlertsPage } from "../features/alerts/AlertsPage";
import { AgriculturePage } from "../features/agriculture/AgriculturePage";
import { ClimatePage } from "../features/climate/ClimatePage";
import { AIAdvisorPage } from "../features/advisor/AIAdvisorPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useLocation } from "../hooks/useLocation";

const emptySubscribe = () => () => {};

export default function App() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem("weathergpt_authenticated") === "true";
    } catch {
      return false;
    }
  });
  const [active, setActive] = useState("ai");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("weathergpt_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("weathergpt_theme", theme);
    } catch {}
  }, [theme]);

  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_language") || "hi";
    } catch {
      return "hi";
    }
  });

  const [userProfile, setUserProfile] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_user_profile") || "traveler";
    } catch {
      return "traveler";
    }
  });

  const handleUserProfileChange = (newProfile) => {
    setUserProfile(newProfile);
    try {
      localStorage.setItem("weathergpt_user_profile", newProfile);
    } catch {}
  };

  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_sound_enabled") !== "false";
    } catch {
      return true;
    }
  });

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("weathergpt_sound_enabled", String(next));
      } catch {}
      return next;
    });
  };

  const [hazardAlerts, setHazardAlerts] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_hazard_alerts") !== "false";
    } catch {
      return true;
    }
  });

  const handleToggleHazardAlerts = async () => {
    const next = !hazardAlerts;
    setHazardAlerts(next);
    try {
      localStorage.setItem("weathergpt_hazard_alerts", String(next));
      if (next && typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          await Notification.requestPermission();
        }
      }
    } catch {}
  };

  const [telemetryInterval, setTelemetryInterval] = useState(() => {
    try {
      return localStorage.getItem("weathergpt_telemetry_interval") || "15m";
    } catch {
      return "15m";
    }
  });

  const handleTelemetryIntervalChange = (newInterval) => {
    setTelemetryInterval(newInterval);
    try {
      localStorage.setItem("weathergpt_telemetry_interval", newInterval);
    } catch {}
  };

  const {
    location,
    updateLocation,
    useCurrentLocation,
    gpsLoading,
    data,
  } = useLocation();

  const [mapFocusTarget, setMapFocusTarget] = useState(null);
  const [aiPrefillPrompt, setAiPrefillPrompt] = useState(null);

  const handleNavigate = (screen, params) => {
    let target = screen;
    if (screen === "map" || screen === "risk_map") {
      target = "risk";
    }

    if (target === "risk" && params) {
      setMapFocusTarget(params);
    } else if (target === "ai" && params?.query) {
      setAiPrefillPrompt(params.query);
    }

    setActive(target);
  };

  if (!mounted) {
    return (
      <div
        style={{
          minHeight: "100vh",
          minHeight: "100dvh",
          width: "100%",
          backgroundColor: "#080808",
          display: "grid",
          placeItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #0284c7, #06b6d4)",
              boxShadow: "0 4px 16px rgba(6, 182, 212, 0.4)",
              display: "grid",
              placeItems: "center",
              animation: "pulse 1.6s ease-in-out infinite",
            }}
          >
            <span style={{ color: "#ffffff", fontWeight: 800, fontSize: "20px", fontFamily: "var(--font-display, sans-serif)" }}>W</span>
          </div>
          <span style={{ color: "var(--text-muted, #666664)", fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "var(--font-data, monospace)" }}>
            INITIALIZING WEATHERGPT...
          </span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLogin={(langCode) => {
          if (langCode) {
            setLanguage(langCode);
            try {
              localStorage.setItem("weathergpt_language", langCode);
            } catch {}
          }
          try {
            localStorage.setItem("weathergpt_authenticated", "true");
          } catch {}
          setIsAuthenticated(true);
          setActive("ai");
        }}
      />
    );
  }

  return (
    <AppLayout
      active={active}
      setActive={setActive}
      mobileOpen={mobileOpen}
      setMobileOpen={setMobileOpen}
      location={location}
      onSelectLocation={updateLocation}
      onUseCurrentLocation={useCurrentLocation}
      gpsLoading={gpsLoading}
      isHistoryOpen={isHistoryOpen}
      setIsHistoryOpen={setIsHistoryOpen}
      collapsed={collapsed}
      onToggleCollapse={toggleCollapsed}
      onSelectPage={setActive}
      data={data}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          className="page-transition"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {active === "overview" && (
            <OverviewPage
              location={location}
              data={data}
              setActive={setActive}
              onNavigate={handleNavigate}
            />
          )}
          {active === "risk" && (
            <RiskPage
              location={location}
              risks={data?.risks || []}
              setActive={setActive}
              onNavigate={handleNavigate}
              focusTarget={mapFocusTarget}
            />
          )}
          {active === "alerts" && (
            <AlertsPage
              location={location}
              alerts={data?.alerts || []}
              onNavigate={handleNavigate}
            />
          )}
          {active === "agriculture" && (
            <AgriculturePage
              location={location}
              data={data}
              onNavigate={handleNavigate}
            />
          )}
          {active === "climate" && (
            <ClimatePage location={location} data={data} />
          )}
          {active === "ai" && (
            <AIAdvisorPage
              location={location}
              isHistoryOpen={isHistoryOpen}
              setIsHistoryOpen={setIsHistoryOpen}
              language={language}
              userProfile={userProfile}
              onNavigate={handleNavigate}
              initialPrompt={aiPrefillPrompt}
              clearInitialPrompt={() => setAiPrefillPrompt(null)}
            />
          )}
          {active === "settings" && (
            <SettingsPage
              darkMode={theme === "dark"}
              onToggleDarkMode={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              language={language}
              onLanguageChange={(lang) => {
                setLanguage(lang);
                try {
                  localStorage.setItem("weathergpt_language", lang);
                } catch {}
              }}
              userProfile={userProfile}
              onUserProfileChange={handleUserProfileChange}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              hazardAlerts={hazardAlerts}
              onToggleHazardAlerts={handleToggleHazardAlerts}
              telemetryInterval={telemetryInterval}
              onTelemetryIntervalChange={handleTelemetryIntervalChange}
              onLogout={() => {
                try {
                  localStorage.removeItem("weathergpt_authenticated");
                } catch {}
                setIsAuthenticated(false);
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </AppLayout>
  );
}
