import { useState, useRef, useEffect } from "react";
import { Menu, MessageSquare, LocateFixed, Bell } from "lucide-react";
import { SearchBar } from "./SearchBar";

export function Topbar({
  onSelectLocation,
  onUseCurrentLocation,
  onMenu,
  active,
  location,
  onToggleHistory,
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

  const getLocCode = (name) => {
    if (!name) return "";
    const codes = {
      Dehradun: "DDN",
      Delhi: "DEL",
      Mussoorie: "MUS",
      Rishikesh: "RSH",
    };
    return codes[name] || name.substring(0, 3).toUpperCase();
  };

  return (
    <header className="topbar">
      {/* MOBILE MENU */}
      <button
        className="mobile-menu"
        onClick={onMenu}
        aria-label="Toggle navigation menu"
      >
        <Menu size={19} />
      </button>

      {/* DYNAMIC MIDDLE CONTENT */}
      {active === "ai" ? (
        <div className="topbar-title">
          <h2 style={{ fontSize: "18px", margin: 0, fontWeight: 600 }}>
            AI Advisor
          </h2>
        </div>
      ) : (
        <SearchBar onSelectLocation={onSelectLocation} />
      )}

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
            <MessageSquare size={19} />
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
            {getLocCode(location?.name)}
          </button>

          {showLocMenu && (
            <div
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
                <LocateFixed
                  size={14}
                  style={{ verticalAlign: "middle", marginRight: "5px" }}
                />
                Use my location
              </button>
            </div>
          )}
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
            <Bell size={19} />
            <i />
          </button>

          {showNotifications && (
            <div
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
                    color: "var(--muted)",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>⚠️</span>
                  <span>
                    <strong>Heavy Rainfall Alert:</strong> Expected 45mm rain
                    over the next 6 hours in {location?.name}.
                  </span>
                </li>
                <li
                  style={{
                    padding: "12px 14px",
                    borderBottom: "1px solid var(--line)",
                    fontSize: "11px",
                    color: "var(--muted)",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>📉</span>
                  <span>
                    <strong>Temperature Drop:</strong> Nightly lows dropping to
                    12°C. Protect sensitive crops.
                  </span>
                </li>
                <li
                  style={{
                    padding: "12px 14px",
                    fontSize: "11px",
                    color: "var(--muted)",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>🌬️</span>
                  <span>
                    <strong>Wind Advisory:</strong> High winds up to 25km/h
                    expected tomorrow morning.
                  </span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
