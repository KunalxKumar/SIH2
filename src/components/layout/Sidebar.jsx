import { CloudRain, Navigation, ShieldAlert, AlertTriangle, Sprout, Bot, Activity, Settings as SettingsIcon } from "lucide-react";

export function Sidebar({ active, setActive, open, setOpen }) {
  const items = [
    ["overview", "Overview", Navigation],
    ["risk", "Risk Map", ShieldAlert],
    ["alerts", "Alerts", AlertTriangle],
    ["agriculture", "Agriculture", Sprout],
    ["ai", "AI Advisor", Bot],
    ["climate", "Climate", Activity],
  ];

  return (
    <>
      {/* Mobile backdrop */}
      <button
        type="button"
        className={`backdrop ${open ? "show" : ""}`}
        onClick={() => setOpen(false)}
        aria-label="Close menu"
      />

      <aside className={`sidebar ${open ? "open" : ""}`}>
        {/* BRAND */}
        <div className="brand">
          <div className="brand-mark">
            <CloudRain size={21} />
          </div>
          <div>
            <strong>WeatherGPT</strong>
            <span>Disaster Intelligence</span>
          </div>
        </div>

        {/* SECTION TITLE */}
        <div className="side-title">MONITORING</div>

        {/* NAVIGATION */}
        <nav>
          {items.map(([id, label, Icon]) => (
            <button
              key={id}
              className={`nav ${active === id ? "active" : ""}`}
              onClick={() => {
                setActive(id);
                setOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === "alerts" && <b>2</b>}
            </button>
          ))}
        </nav>

        <div className="side-spacer" />

        {/* SETTINGS */}
        <button
          className={`nav ${active === "settings" ? "active" : ""}`}
          onClick={() => {
            setActive("settings");
            setOpen(false);
          }}
        >
          <SettingsIcon size={18} />
          <span>Settings</span>
        </button>

        {/* SYSTEM STATUS */}
        <div className="system">
          <span>
            <i />
            Systems online
          </span>
          <small>Live data connection ready</small>
        </div>
      </aside>
    </>
  );
}
