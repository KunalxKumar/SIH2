import { useState } from "react";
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
    settings: <SettingsPage />,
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
    >
      {pages[active] || <SettingsPage />}
    </AppLayout>
  );
}
