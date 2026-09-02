import { useState } from "react";
import {
  NotificationBing,
  Mobile,
  LanguageSquare,
  Global,
  Location,
  ShieldTick,
  Moon,
  Sun1,
} from "iconsax-react";

export function SettingsPage({ darkMode, onToggleDarkMode }) {
  const [alerts, setAlerts] = useState(true);
  const [language, setLanguage] = useState("English");

  return (
    <div className="page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>PREFERENCES</small>
          <h1>Settings</h1>
          <p>Configure alerts, accessibility and location behaviour.</p>
        </div>
      </div>

      <div className="settings">
        {/* NOTIFICATIONS */}
        <section className="card settings-card">
          <small>NOTIFICATIONS</small>
          <h2>Alert preferences</h2>

          <div className="setting">
            <div className="set-icon">
              <NotificationBing size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Hazard alerts</b>
              <span>Receive high-priority risk notifications.</span>
            </div>

            <button
              type="button"
              className={`toggle ${alerts ? "on" : ""}`}
              onClick={() => setAlerts(!alerts)}
              aria-label="Toggle hazard alerts"
            >
              <i />
            </button>
          </div>

          <div className="setting">
            <div className="set-icon">
              <Mobile size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Mobile alerts</b>
              <span>Optimise warning messages for small screens.</span>
            </div>

            <em>Automatic</em>
          </div>

          <div className="setting">
            <div className="set-icon">
              {darkMode ? <Moon size={18} variant="TwoTone" /> : <Sun1 size={18} variant="TwoTone" />}
            </div>

            <div>
              <b>Dark mode</b>
              <span>Use a lower-glare interface for night operations.</span>
            </div>

            <button
              type="button"
              className={`toggle ${darkMode ? "on" : ""}`}
              onClick={onToggleDarkMode}
              aria-label="Toggle dark mode"
              aria-pressed={darkMode}
            >
              <i />
            </button>
          </div>
        </section>

        {/* ACCESSIBILITY */}
        <section className="card settings-card">
          <small>ACCESSIBILITY</small>
          <h2>Language & access</h2>

          <div className="setting">
            <div className="set-icon">
              <LanguageSquare size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Language</b>
              <span>Choose the language for advisories.</span>
            </div>

            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            >
              <option>English</option>
              <option>Hindi</option>
              <option>Garhwali</option>
            </select>
          </div>

          <div className="setting">
            <div className="set-icon">
              <Global size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Map provider</b>
              <span>OpenStreetMap base layer.</span>
            </div>

            <em>OpenStreetMap</em>
          </div>
        </section>

        {/* DATA & PRIVACY */}
        <section className="card settings-card wide">
          <small>DATA & PRIVACY</small>
          <h2>Location behaviour</h2>

          <div className="setting">
            <div className="set-icon">
              <Location size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Location access</b>
              <span>
                Your browser location centres the map and requests
                location-specific data.
              </span>
            </div>

            <em>Browser controlled</em>
          </div>

          <div className="setting">
            <div className="set-icon">
              <ShieldTick size={18} variant="TwoTone" />
            </div>

            <div>
              <b>Model transparency</b>
              <span>
                Risk scores should expose contributing variables and model
                confidence when the backend is connected.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
