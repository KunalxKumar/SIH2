import { useEffect, useState } from "react";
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

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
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

  const {
    location,
    updateLocation,
    useCurrentLocation,
    gpsLoading,
    data,
  } = useLocation();

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLogin={() => {
          setIsAuthenticated(true);
          setActive("ai");
        }}
      />
    );
  }

  const pages = {
    overview: (
      <OverviewPage
        location={location}
        data={data}
        setActive={setActive}
      />
    ),
    risk: <RiskPage location={location} risks={data.risks} />,
    alerts: <AlertsPage location={location} alerts={data.alerts} />,
    agriculture: <AgriculturePage location={location} />,
    climate: <ClimatePage location={location} />,
    ai: (
      <AIAdvisorPage
        location={location}
        isHistoryOpen={isHistoryOpen}
        setIsHistoryOpen={setIsHistoryOpen}
      />
    ),
    settings: (
      <SettingsPage
        darkMode={theme === "dark"}
        onToggleDarkMode={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
      />
    ),
  };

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
          {pages[active] || <SettingsPage />}
        </motion.div>
      </AnimatePresence>
    </AppLayout>
  );
}
