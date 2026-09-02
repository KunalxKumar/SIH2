import { LocateFixed } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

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
  children,
}) {
  return (
    <div className="app">
      {/* SIDEBAR */}
      <Sidebar
        active={active}
        setActive={setActive}
        open={mobileOpen}
        setOpen={setMobileOpen}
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
        />

        {/* GPS LOADING */}
        {gpsLoading && (
          <div className="gps-loading">
            <LocateFixed size={15} />
            Getting your location...
          </div>
        )}

        {/* CURRENT PAGE */}
        {children}
      </main>
    </div>
  );
}
