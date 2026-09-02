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
import { playSnick } from "../../utils/sound";

export function Sidebar({ active, setActive, open, setOpen }) {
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

      <aside className={`sidebar ${open ? "open" : ""}`}>
        {/* BRAND */}
        <div className="brand">
          <div className="brand-mark">
            <CloudSunny size={22} variant="TwoTone" />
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
                playSnick(960);
                setActive(id);
                setOpen(false);
              }}
            >
              <Icon size={19} variant="TwoTone" />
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
          <Setting2 size={19} variant="TwoTone" />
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
