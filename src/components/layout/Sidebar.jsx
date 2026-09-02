import {
  CloudSunny,
  Radar,
  Radar2,
  Danger,
  Tree,
  Cpu,
  Activity,
  Setting2,
  ArrowLeft2,
  ArrowRight2,
} from "iconsax-react";
import { playSnick } from "../../utils/sound";

export function Sidebar({ active, setActive, open, setOpen, collapsed, onToggleCollapse }) {
  const items = [
    ["overview", "Overview", Radar],
    ["risk", "Risk Map", Radar2],
    ["alerts", "Alerts", Danger],
    ["agriculture", "Agriculture", Tree],
    ["ai", "AI Advisor", Cpu],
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

      <aside className={`sidebar ${open ? "open" : ""} ${collapsed ? "collapsed" : ""}`}>
        {/* BRAND & COLLAPSE TOGGLE */}
        <div className="brand">
          <div className="brand-mark" title="WeatherGPT">
            <CloudSunny size={22} variant="TwoTone" />
          </div>
          <div className="brand-text">
            <strong>WeatherGPT</strong>
            <span>Disaster Intelligence</span>
          </div>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ArrowRight2 size={16} variant="TwoTone" />
            ) : (
              <ArrowLeft2 size={16} variant="TwoTone" />
            )}
          </button>
        </div>

        {/* SECTION TITLE */}
        <div className="side-title">MONITOR</div>

        {/* NAVIGATION */}
        <nav>
          {items.map(([id, label, Icon], index) => (
            <button
              key={id}
              className={`nav ${active === id ? "active" : ""}`}
              title={collapsed ? label : undefined}
              onClick={() => {
                playSnick(960);
                setActive(id);
                setOpen(false);
              }}
            >
              <Icon size={19} variant="TwoTone" />
              <span className="nav-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="nav-label">{label}</span>
              {id === "alerts" && <b>2</b>}
            </button>
          ))}
        </nav>

        <div className="side-spacer" />

        <div className="side-title side-title-analysis">ANALYSIS</div>

        {/* SETTINGS */}
        <button
          className={`nav ${active === "settings" ? "active" : ""}`}
          title={collapsed ? "Settings" : undefined}
          onClick={() => {
            setActive("settings");
            setOpen(false);
          }}
        >
          <Setting2 size={19} variant="TwoTone" />
          <span className="nav-label">Settings</span>
        </button>

        {/* SYSTEM STATUS */}
        <div className="system" title={collapsed ? "Systems online - Live data ready" : undefined}>
          <span className="system-status-indicator">
            <i className="system-dot" />
            <strong className="system-title">Systems online</strong>
          </span>
          <small className="system-desc">Live data connection ready</small>
        </div>
      </aside>
    </>
  );
}
