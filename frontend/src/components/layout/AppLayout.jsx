'use client';
import { Gps } from "iconsax-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileBottomNav } from "./MobileBottomNav";

export function AppLayout({
  active,
  setActive,
  mobileOpen,
  setMobileOpen,
  location,
  onSelectLocation,
  onUseCurrentLocation,
  gpsLoading,
  isHistoryOpen,
  setIsHistoryOpen,
  collapsed,
  onToggleCollapse,
  onSelectPage,
  data,
  children,
}) {
  return (
    <div className={`app ${collapsed ? "sidebar-collapsed" : ""}`}>
      {/* SIDEBAR */}
      <Sidebar
        active={active}
        setActive={setActive}
        open={mobileOpen}
        setOpen={setMobileOpen}
        collapsed={collapsed}
        onSelectPage={onSelectPage}
        alertsCount={data?.alerts?.length ?? 0}
      />

      {/* MAIN CONTENT */}
      <main>
        <Topbar
          onSelectLocation={onSelectLocation}
          onUseCurrentLocation={onUseCurrentLocation}
          onMenu={() => setMobileOpen(true)}
          active={active}
          location={location}
          onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          onSelectPage={onSelectPage}
          data={data}
        />

        {/* GPS TELEMETRY 2.5D ANIMATED LOADER */}
        {gpsLoading && (
          <div className="gps-loading" role="status" aria-live="polite">
            <div className="radar-spinner" aria-hidden="true">
              <span className="radar-ring"></span>
              <span className="radar-sweep-beam"></span>
              <Gps size={16} variant="TwoTone" className="radar-icon" />
            </div>
            <div className="gps-loading-text">
              <strong>Acquiring Satellite Telemetry</strong>
              <span>Pinpointing live GPS coordinates...</span>
            </div>
          </div>
        )}

        {/* CURRENT PAGE */}
        {children}

        {/* MOBILE PWA BOTTOM NAVIGATION (Exclusively visible on mobile <= 800px) */}
        <MobileBottomNav
          active={active}
          setActive={setActive}
          alertsCount={data?.alerts?.length ?? 0}
          onToggleMenu={() => setMobileOpen(!mobileOpen)}
        />
      </main>
    </div>
  );
}
