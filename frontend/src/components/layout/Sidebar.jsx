'use client';
import {
  CloudSunny,
  Radar,
  Radar2,
  Danger,
  Tree,
  Cpu,
  Activity,
  Setting2,
} from "iconsax-react";
import { motion } from "motion/react";
import { playSnick } from "../../utils/sound";

export function Sidebar({ active, setActive, open, setOpen, collapsed, alertsCount = 0 }) {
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

      <motion.aside
        className={`sidebar ${open ? "open" : ""} ${collapsed ? "collapsed" : ""}`}
        animate={{ width: collapsed ? 72 : 224, minWidth: collapsed ? 72 : 224 }}
        transition={{ duration: 0.28, ease: "easeInOut" }}
      >
        {/* BRAND & COLLAPSE TOGGLE */}
        <div className="brand">
          <div className="brand-mark" title="WeatherGPT">
            <CloudSunny size={22} variant="TwoTone" />
          </div>
          <div className="brand-text">
            <strong>WeatherGPT</strong>
            <span>Disaster Intelligence</span>
          </div>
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
              {active === id && <motion.i className="active-nav-indicator" layoutId="active-nav-indicator" transition={{ duration: 0.25 }} />}
              <Icon size={19} variant="TwoTone" />
              <span className="nav-number">{String(index + 1).padStart(2, "0")}</span>
              <motion.span className="nav-label" animate={{ opacity: collapsed ? 0 : 1 }} transition={{ duration: 0.18 }}>{label}</motion.span>
              {id === "alerts" && alertsCount > 0 && <b>{alertsCount}</b>}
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
          <motion.span className="nav-label" animate={{ opacity: collapsed ? 0 : 1 }} transition={{ duration: 0.18 }}>Settings</motion.span>
        </button>

        {/* SYSTEM STATUS */}
        <div className="system" title={collapsed ? "Systems online - Live data ready" : undefined}>
          <span className="system-status-indicator">
            <i className="system-dot" />
            <strong className="system-title">Systems online</strong>
          </span>
          <small className="system-desc">Live data connection ready</small>
        </div>
      </motion.aside>
    </>
  );
}
