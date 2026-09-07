'use client';
import { useState, useEffect } from "react";
import {
  NotificationBing,
  Mobile,
  LanguageSquare,
  Global,
  Location,
  ShieldTick,
  Moon,
  Sun1,
  Profile2User,
  VolumeHigh,
  VolumeCross,
  Trash,
  TickCircle,
  Refresh,
} from "iconsax-react";
import { playSnick, playPop } from "../../utils/sound";

export function SettingsPage({
  darkMode = true,
  onToggleDarkMode,
  language = "hi",
  onLanguageChange,
  userProfile = "traveler",
  onUserProfileChange,
  soundEnabled = true,
  onToggleSound,
  hazardAlerts = true,
  onToggleHazardAlerts,
  telemetryInterval = "15m",
  onTelemetryIntervalChange,
  onLogout,
}) {
  // Local draft state for explicit saving
  const [draftProfile, setDraftProfile] = useState(userProfile);
  const [draftLang, setDraftLang] = useState(language);
  const [draftDark, setDraftDark] = useState(darkMode);
  const [draftSound, setDraftSound] = useState(soundEnabled);
  const [draftAlerts, setDraftAlerts] = useState(hazardAlerts);
  const [draftInterval, setDraftInterval] = useState(telemetryInterval);
  const [draftUnits, setDraftUnits] = useState(() => {
    if (typeof window === "undefined") return "metric";
    return localStorage.getItem("weathergpt_units") || "metric";
  });

  const [saveStatus, setSaveStatus] = useState(null); // 'saving' | 'saved' | null
  const [clearStatus, setClearStatus] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "default";
  });
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(window.navigator.standalone)
    );
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = () => {
      setIsStandalone(
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean(window.navigator.standalone)
      );
    };
    window.addEventListener("pwa-can-install", handler);

    return () => window.removeEventListener("pwa-can-install", handler);
  }, []);

  const hasUnsavedChanges =
    draftProfile !== userProfile ||
    draftLang !== language ||
    draftDark !== darkMode ||
    draftSound !== soundEnabled ||
    draftAlerts !== hazardAlerts ||
    draftInterval !== telemetryInterval;

  const handleSaveAllSettings = () => {
    playSnick(1200);
    setSaveStatus("saving");

    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("weathergpt_profile", draftProfile);
        localStorage.setItem("weathergpt_language", draftLang);
        localStorage.setItem("weathergpt_theme", draftDark ? "dark" : "light");
        localStorage.setItem("weathergpt_sound", String(draftSound));
        localStorage.setItem("weathergpt_hazard_alerts", String(draftAlerts));
        localStorage.setItem("weathergpt_telemetry_interval", draftInterval);
        localStorage.setItem("weathergpt_units", draftUnits);
      }

      // Apply changes to parent state immediately
      if (draftProfile !== userProfile && typeof onUserProfileChange === "function") {
        onUserProfileChange(draftProfile);
      }
      if (draftLang !== language && typeof onLanguageChange === "function") {
        onLanguageChange(draftLang);
      }
      if (draftDark !== darkMode && typeof onToggleDarkMode === "function") {
        onToggleDarkMode();
      }
      if (draftSound !== soundEnabled && typeof onToggleSound === "function") {
        onToggleSound();
      }
      if (draftAlerts !== hazardAlerts && typeof onToggleHazardAlerts === "function") {
        onToggleHazardAlerts();
      }
      if (draftInterval !== telemetryInterval && typeof onTelemetryIntervalChange === "function") {
        onTelemetryIntervalChange(draftInterval);
      }

      setTimeout(() => {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus(null), 3500);
      }, 300);
    } catch (err) {
      console.error("Failed saving settings:", err);
      setSaveStatus(null);
    }
  };

  const handleClearCacheAndHistory = () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("weathergpt_advisor_queries");
        localStorage.removeItem("weathergpt_offline_cache_v1");
      }
      playSnick(1200);
      setClearStatus("success");
      setTimeout(() => setClearStatus(null), 3000);
    } catch {
      setClearStatus("error");
      setTimeout(() => setClearStatus(null), 3000);
    }
  };

  return (
    <div className="page">
      {/* INTRO WITH SAVE BUTTON */}
      <div className="intro" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <small>PREFERENCES & OPERATIONAL SYSTEM</small>
          <h1>Settings</h1>
          <p>Configure operational persona, localized advisory language, hazard alerts, telemetry intervals, and unit standards.</p>
        </div>

        {/* PRIMARY SAVE ACTION BUTTON */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
          {saveStatus === "saved" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#10b981", fontSize: "13px", fontWeight: 700 }}>
              <TickCircle size={18} variant="Bold" />
              Settings Saved & Applied!
            </span>
          )}
          <button
            type="button"
            onClick={handleSaveAllSettings}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: hasUnsavedChanges ? "linear-gradient(135deg, #0284c7, #06b6d4)" : "#0284c7",
              color: "#ffffff",
              border: "none",
              padding: "10px 22px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: hasUnsavedChanges ? "0 0 16px rgba(6, 182, 212, 0.45)" : "0 2px 8px rgba(0, 0, 0, 0.2)",
              transition: "all 0.2s ease",
            }}
          >
            <TickCircle size={16} />
            <span>{saveStatus === "saving" ? "Applying..." : "Save Settings"}</span>
          </button>
        </div>
      </div>

      <div className="settings">
        {/* CONTEXTUAL DECISION PROFILE (OPERATIONAL PERSONA) */}
        <section className="card settings-card wide">
          <small>CONTEXTUAL DECISION SUPPORT</small>
          <h2>Operational Persona</h2>

          <div className="setting" style={{ borderTop: "none" }}>
            <div className="set-icon">
              <Profile2User size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Advisory Persona Profile</b>
              <span>
                Tailors AI safety directives, threshold alerts, and transit guidance to your operational role nationwide.
              </span>
            </div>

            <select
              value={draftProfile}
              onChange={(e) => setDraftProfile(e.target.value)}
              aria-label="Select user operational persona"
            >
              <option value="traveler">Traveler / Commuter (Corridor Transit & Pass Clearance)</option>
              <option value="farmer">Farmer / Agronomist (Terrace Crops, Spray & Soil Moisture)</option>
              <option value="authority">Disaster Authority / SDRF / NDMA (Evacuation & Rescue Thresholds)</option>
              <option value="general">General Citizen (Local Weather & Family Vigilance)</option>
              <option value="logistics">Freight & Logistics (Highway Closures & Heavy Cargo)</option>
            </select>
          </div>
        </section>

        {/* NOTIFICATIONS & DISPLAY */}
        <section className="card settings-card">
          <small>ALERTS & DISPLAY</small>
          <h2>Alert preferences</h2>

          <div className="setting">
            <div className="set-icon">
              <NotificationBing size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Hazard alerts</b>
              <span>
                Real-time push notifications for Red/Orange IMD warnings ({notificationPermission === "granted" ? "Permission Granted" : "Browser Controlled"}).
              </span>
            </div>

            <button
              type="button"
              className={`toggle ${draftAlerts ? "on" : ""}`}
              onClick={() => {
                playSnick(950);
                setDraftAlerts(!draftAlerts);
              }}
              aria-label="Toggle hazard alerts"
            >
              <i />
            </button>
          </div>

          <div className="setting">
            <div className="set-icon">
              {draftDark ? <Moon size={18} variant="TwoTone" /> : <Sun1 size={18} variant="TwoTone" />}
            </div>

            <div>
              <b>Tactical dark mode</b>
              <span>Lower-glare interface optimized for night operations and low-light field inspections.</span>
            </div>

            <button
              type="button"
              className={`toggle ${draftDark ? "on" : ""}`}
              onClick={() => {
                playSnick(900);
                setDraftDark(!draftDark);
              }}
              aria-label="Toggle dark mode"
              aria-pressed={draftDark}
            >
              <i />
            </button>
          </div>

          <div className="setting">
            <div className="set-icon">
              <Refresh size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Telemetry polling interval</b>
              <span>Frequency of background atmospheric and Doppler radar synchronization.</span>
            </div>

            <select
              value={draftInterval}
              onChange={(e) => {
                playSnick(1000);
                setDraftInterval(e.target.value);
              }}
              aria-label="Select telemetry polling interval"
            >
              <option value="5m">Every 5 minutes (Intensive Watch)</option>
              <option value="15m">Every 15 minutes (Recommended)</option>
              <option value="30m">Every 30 minutes (Eco Mode)</option>
              <option value="1h">Every 1 hour (Low Bandwidth)</option>
            </select>
          </div>

          <div className="setting">
            <div className="set-icon">
              <Global size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Measurement Standard & Units</b>
              <span>Temperature, wind velocity, and atmospheric pressure representation.</span>
            </div>

            <select
              value={draftUnits}
              onChange={(e) => {
                playSnick(900);
                setDraftUnits(e.target.value);
              }}
              aria-label="Select measurement units"
            >
              <option value="metric">Metric Standards (°C, km/h, mm rainfall, hPa)</option>
              <option value="imperial">Imperial Standards (°F, mph, inches, inHg)</option>
            </select>
          </div>
        </section>

        {/* ACCESSIBILITY & AUDIO */}
        <section className="card settings-card">
          <small>ACCESSIBILITY & AUDIO</small>
          <h2>Language & sound</h2>

          <div className="setting">
            <div className="set-icon">
              <LanguageSquare size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Advisory language & dialect</b>
              <span>Vernacular used for AI contextual briefings and synthesized speech.</span>
            </div>

            <select
              value={draftLang}
              onChange={(event) => {
                playPop(850);
                setDraftLang(event.target.value);
              }}
              aria-label="Select advisory language"
            >
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="en">English (Standard)</option>
              <option value="garh">गढ़वाली (Garhwali)</option>
              <option value="kuma">कुमाऊँनी (Kumaoni)</option>
              <option value="bn">বাংলা (Bengali)</option>
              <option value="mr">मराठी (Marathi)</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
            </select>
          </div>

          <div className="setting">
            <div className="set-icon">
              {draftSound ? <VolumeHigh size={18} variant="TwoTone" /> : <VolumeCross size={18} variant="TwoTone" />}
            </div>

            <div>
              <b>Tactile audio feedback</b>
              <span>Synthesizer acoustic feedback cues on buttons, map shifts, and message reception.</span>
            </div>

            <button
              type="button"
              className={`toggle ${draftSound ? "on" : ""}`}
              onClick={() => {
                playSnick(850);
                setDraftSound(!draftSound);
              }}
              aria-label="Toggle sound feedback"
            >
              <i />
            </button>
          </div>

          <div className="setting">
            <div className="set-icon">
              <Global size={18} variant="TwoTone" />
            </div>

            <div>
              <b>GIS map baselayers</b>
              <span>High-contrast Carto Dark and OpenStreetMap terrain relief tiles.</span>
            </div>

            <em style={{ color: "var(--accent-cyan)", fontWeight: 600 }}>Carto & OSM Active</em>
          </div>
        </section>

        {/* APPLICATION & OFFLINE PWA */}
        <section className="card settings-card wide">
          <small>APPLICATION & FIELD RESILIENCE</small>
          <h2>Progressive Web App & Storage</h2>

          <div className="setting">
            <div className="set-icon">
              <Mobile size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Install to Home Screen</b>
              <span>
                {isStandalone
                  ? "WeatherGPT is installed and operating in standalone app mode."
                  : "Install WeatherGPT for full-screen emergency access, offline caching, and instant startup."}
              </span>
            </div>

            {isStandalone ? (
              <em style={{ color: "var(--accent-cyan)", fontWeight: 700 }}>Standalone Mode Active</em>
            ) : (
              <button
                type="button"
                className="text-action"
                style={{
                  background: "var(--primary)",
                  color: "#ffffff",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  cursor: "pointer",
                  border: "none",
                  fontWeight: 700,
                  boxShadow: "0 2px 8px rgba(2, 132, 199, 0.3)",
                }}
                onClick={() => {
                  playPop(900);
                  if (typeof window !== "undefined" && window.weatherGptInstallPwa) {
                    window.weatherGptInstallPwa();
                  } else {
                    alert("To install WeatherGPT on your device, tap the browser menu (or share icon) and select 'Add to Home Screen'.");
                  }
                }}
              >
                Install App
              </button>
            )}
          </div>

          <div className="setting">
            <div className="set-icon">
              <ShieldTick size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Offline field resilience</b>
              <span>Service worker pre-caches topographic tiles, corridor risk GeoJSON, and recent alerts for zero-connectivity mountain zones.</span>
            </div>

            <em style={{ color: "#10b981", fontWeight: 700 }}>Service Worker Active</em>
          </div>

          <div className="setting">
            <div className="set-icon">
              <Trash size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Clear offline cache & chat logs</b>
              <span>Delete locally saved AI advisor queries and cached satellite telemetry tiles.</span>
            </div>

            {clearStatus === "success" ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#10b981", fontSize: "12px", fontWeight: 700 }}>
                <TickCircle size={14} />
                Cleared!
              </span>
            ) : (
              <button
                type="button"
                style={{
                  background: "rgba(239, 68, 68, 0.12)",
                  color: "#f87171",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
                onClick={handleClearCacheAndHistory}
              >
                Clear Data
              </button>
            )}
          </div>

          {typeof onLogout === "function" && (
            <div className="setting">
              <div className="set-icon">
                <Refresh size={18} variant="TwoTone" />
              </div>

              <div>
                <b>Switch User / Re-run Onboarding</b>
                <span>Return to the initial dialect detection and language selection screen.</span>
              </div>

              <button
                type="button"
                style={{
                  background: "var(--surface)",
                  color: "var(--text)",
                  border: "1px solid var(--border)",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
                onClick={() => {
                  playSnick(800);
                  onLogout();
                }}
              >
                Switch
              </button>
            </div>
          )}
        </section>

        {/* BOTTOM SAVE & IMPLEMENT ACTION BAR */}
        <section
          className="card settings-card wide"
          style={{
            background: "linear-gradient(135deg, rgba(2, 132, 199, 0.12), rgba(6, 182, 212, 0.18))",
            borderColor: "rgba(6, 182, 212, 0.4)",
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
            padding: "18px 24px",
          }}
        >
          <div>
            <b style={{ fontSize: "15px", color: "var(--text)", display: "block" }}>
              Ready to implement preferences?
            </b>
            <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
              Changes will take effect immediately across all telemetry streams, AI advisor dialogues, and maps.
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {saveStatus === "saved" && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#10b981", fontSize: "13px", fontWeight: 700 }}>
                <TickCircle size={18} variant="Bold" />
                Saved & Implemented!
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveAllSettings}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "linear-gradient(135deg, #0284c7, #06b6d4)",
                color: "#ffffff",
                border: "none",
                padding: "12px 28px",
                borderRadius: "8px",
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 4px 14px rgba(6, 182, 212, 0.4)",
                transition: "all 0.2s ease",
              }}
            >
              <TickCircle size={18} />
              <span>{saveStatus === "saving" ? "Applying Settings..." : "Save Changes"}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
