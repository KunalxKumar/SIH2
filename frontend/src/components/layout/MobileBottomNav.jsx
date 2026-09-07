'use client';
import { Radar, Radar2, Cpu, Danger, Category } from "iconsax-react";
import { playSnick } from "../../utils/sound";

export function MobileBottomNav({ active, setActive, alertsCount = 0, onToggleMenu }) {
  const isMoreActive = active === "agriculture" || active === "climate" || active === "settings";

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      <button
        type="button"
        className={`mobile-nav-btn ${active === "overview" ? "active" : ""}`}
        onClick={() => {
          playSnick(960);
          setActive("overview");
        }}
        aria-label="Overview"
      >
        <Radar size={20} variant={active === "overview" ? "Bold" : "TwoTone"} />
        <span>Overview</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn ${active === "risk" ? "active" : ""}`}
        onClick={() => {
          playSnick(960);
          setActive("risk");
        }}
        aria-label="Risk Map"
      >
        <Radar2 size={20} variant={active === "risk" ? "Bold" : "TwoTone"} />
        <span>Risk Map</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn ${active === "ai" ? "active" : ""}`}
        onClick={() => {
          playSnick(960);
          setActive("ai");
        }}
        aria-label="AI Advisor"
      >
        <Cpu size={20} variant={active === "ai" ? "Bold" : "TwoTone"} />
        <span>AI Advisor</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn ${active === "alerts" ? "active" : ""}`}
        onClick={() => {
          playSnick(960);
          setActive("alerts");
        }}
        aria-label="Alerts"
      >
        <Danger size={20} variant={active === "alerts" ? "Bold" : "TwoTone"} />
        <span>Alerts</span>
        {alertsCount > 0 && <span className="mobile-nav-badge">{alertsCount}</span>}
      </button>

      <button
        type="button"
        className={`mobile-nav-btn ${isMoreActive ? "active" : ""}`}
        onClick={() => {
          playSnick(960);
          if (typeof onToggleMenu === "function") onToggleMenu();
        }}
        aria-label="More Menu"
      >
        <Category size={20} variant={isMoreActive ? "Bold" : "TwoTone"} />
        <span>Menu</span>
      </button>
    </nav>
  );
}
