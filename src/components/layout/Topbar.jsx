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
            className="topbar-icon-button"
            onClick={onToggleHistory}
            aria-label="Toggle chat history"
          >
            <MessageText size={20} variant="TwoTone" />
          </button>
        )}

        <div className="topbar-popover-wrap" ref={locRef}>
          <button
            className="location-code-box"
            onClick={() => setShowLocMenu(!showLocMenu)}
            title={location?.name}
          >
            {locCode}
          </button>

          <AnimatePresence>
          {showLocMenu && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.16 }}
              className="topbar-dropdown location-dropdown"
            >
              <p className="dropdown-current-location">
                <strong>Current:</strong> {location?.name}
              </p>
              <button
                onClick={() => {
                  onUseCurrentLocation();
                  setShowLocMenu(false);
                }}
                className="dropdown-primary-action"
              >
                <Gps
                  size={16}
                  variant="TwoTone"
                  className="dropdown-action-icon"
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

        <div className="topbar-popover-wrap" ref={notifRef}>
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
              className="topbar-dropdown notification-dropdown"
            >
              <div className="notification-head">
                <h3>
                  Updates for {location?.name}
                </h3>
              </div>
              <ul className="notification-list">
                <li
                  className="notification-item"
                >
                  <Danger size={16} variant="TwoTone" className="notification-icon critical" />
                  <span>
                    <strong>Heavy Rainfall Alert</strong> Expected 45mm rain
                    over the next 6 hours in {location?.name}.
                  </span>
                </li>
                <li
                  className="notification-item"
                >
                  <TrendDown size={16} variant="TwoTone" className="notification-icon moderate" />
                  <span>
                    <strong>Temperature Drop</strong> Nightly lows dropping to
                    12°C. Protect sensitive crops.
                  </span>
                </li>
                <li
                  className="notification-item"
                >
                  <Wind2 size={16} variant="TwoTone" className="notification-icon info" />
                  <span>
                    <strong>Wind Advisory</strong> High winds up to 25km/h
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
