import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  HambergerMenu,
  MessageText,
  Gps,
  NotificationBing,
  Danger,
  TrendDown,
  Wind2,
} from "iconsax-react";
import { SearchBar } from "./SearchBar";

export function Topbar({
  onSelectLocation,
  onUseCurrentLocation,
  onMenu,
  active,
  location,
  onToggleHistory,
  collapsed,
  onToggleCollapse,
  onSelectPage,
}) {
  const [showLocMenu, setShowLocMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const locRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (locRef.current && !locRef.current.contains(event.target)) {
        setShowLocMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const locCode = location?.name ? location.name.slice(0, 3).toUpperCase() : "";

  return (
    <header className="topbar">
      {/* MOBILE MENU BUTTON */}
      <button
        className="mobile-menu"
        onClick={onMenu}
        aria-label="Toggle navigation menu"
      >
        <HambergerMenu size={20} variant="TwoTone" />
      </button>

      {/* DESKTOP SIDEBAR COLLAPSE TOGGLE BUTTON */}
      <button
        className="collapse-toggle"
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <HambergerMenu size={18} variant="TwoTone" />
      </button>

      {/* DYNAMIC MIDDLE CONTENT */}
      <SearchBar onSelectLocation={onSelectLocation} onSelectPage={onSelectPage} />

      {/* RIGHT SIDE */}
      <div className="top-right">
        {active === "ai" && (
          <button
            onClick={onToggleHistory}
            style={{
              background: "rgba(0,0,0,0.05)",
              border: "none",
              color: "var(--ink)",
              cursor: "pointer",
              width: "36px",
              height: "36px",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            aria-label="Toggle chat history"
          >
            <MessageText size={20} variant="TwoTone" />
          </button>
        )}

        <div style={{ position: "relative" }} ref={locRef}>
          <button
            className="location-code-box"
            onClick={() => setShowLocMenu(!showLocMenu)}
            title={location?.name}
            style={{
              background: "rgba(0,0,0,0.05)",
              border: "none",
              color: "var(--ink)",
              cursor: "pointer",
              padding: "4px 8px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "bold",
            }}
          >
            {locCode}
          </button>

          <AnimatePresence>
          {showLocMenu && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.16 }}
              style={{
                position: "absolute",
                top: "100%",
                right: 0,
                marginTop: "8px",
                background: "var(--surface)",
                border: "1px solid var(--line)",
                padding: "12px",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                width: "200px",
                zIndex: 1000,
              }}
            >
              <p
                style={{
                  margin: "0 0 10px 0",
                  fontSize: "13px",
                  color: "var(--ink)",
                }}
              >
                <strong>Current:</strong> {location?.name}
              </p>
              <button
                onClick={() => {
                  onUseCurrentLocation();
                  setShowLocMenu(false);
                }}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "none",
                  background: "var(--primary)",
                  color: "white",
                  borderRadius: "6px",
                  fontSize: "11px",
                  cursor: "pointer",
                }}
              >
                <Gps
                  size={16}
                  variant="TwoTone"
                  style={{ verticalAlign: "middle", marginRight: "5px" }}
                />
                Use my location
              </button>
            </motion.div>
          )}
          </AnimatePresence>
        </div>

        <span className="gps-status">
          <i />
          GPS active
        </span>

        <div style={{ position: "relative" }} ref={notifRef}>
          <button
            className="bell"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notifications"
          >
            <NotificationBing size={20} variant="TwoTone" />
            <i />
          </button>

          <AnimatePresence>
          {showNotifications && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.16 }}
              style={{
                position: "absolute",
                top: "100%",
                right: 0,
                marginTop: "8px",
                background: "var(--surface)",
                border: "1px solid var(--line)",
                padding: "0",
                borderRadius: "8px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                width: "260px",
                zIndex: 1000,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "12px 14px",
                  borderBottom: "1px solid var(--line)",
                  background: "rgba(255,255,255,0.02)",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "13px", fontWeight: 600 }}>
                  Updates for {location?.name}
                </h3>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                <li
                  style={{
                    padding: "12px 14px",
                    borderBottom: "1px solid var(--line)",
                    fontSize: "11px",
                    color: "var(--ink-secondary)",
                    lineHeight: "1.5",
                    display: "flex",
                    gap: "10px",
                    alignItems: "flex-start",
                  }}
                >
                  <Danger size={16} variant="TwoTone" style={{ color: "var(--bauhaus-red)", flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    <strong style={{ color: "#ffffff", display: "block", marginBottom: "2px" }}>Heavy Rainfall Alert</strong> Expected 45mm rain
                    over the next 6 hours in {location?.name}.
                  </span>
                </li>
                <li
                  style={{
                    padding: "12px 14px",
                    borderBottom: "1px solid var(--line)",
                    fontSize: "11px",
                    color: "var(--ink-secondary)",
                    lineHeight: "1.5",
                    display: "flex",
                    gap: "10px",
                    alignItems: "flex-start",
                  }}
                >
                  <TrendDown size={16} variant="TwoTone" style={{ color: "var(--bauhaus-yellow)", flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    <strong style={{ color: "#ffffff", display: "block", marginBottom: "2px" }}>Temperature Drop</strong> Nightly lows dropping to
                    12°C. Protect sensitive crops.
                  </span>
                </li>
                <li
                  style={{
                    padding: "12px 14px",
                    fontSize: "11px",
                    color: "var(--ink-secondary)",
                    lineHeight: "1.5",
                    display: "flex",
                    gap: "10px",
                    alignItems: "flex-start",
                  }}
                >
                  <Wind2 size={16} variant="TwoTone" style={{ color: "var(--bauhaus-blue)", flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    <strong style={{ color: "#ffffff", display: "block", marginBottom: "2px" }}>Wind Advisory</strong> High winds up to 25km/h
                    expected tomorrow morning.
                  </span>
                </li>
              </ul>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
