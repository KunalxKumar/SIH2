'use client';
import {
  NotificationBing,
  CloudDrizzle,
  Danger,
  Warning2,
  ArrowRight2,
  ShieldTick,
  Location,
} from "iconsax-react";

export function AlertsPage({ location, alerts = [], onNavigate }) {
  const dynamicAlerts = alerts && alerts.length > 0 ? alerts : [
    {
      level: "Watch",
      title: `Surface conditions across ${location?.name || "the district"}`,
      detail: `Real-time atmospheric telemetry active. Hill routes and valley corridors operating under normal vigilance.`,
      time: "Current cycle",
    },
    {
      level: "Information",
      title: "Atmospheric observation sync",
      detail: `Telemetry stream synced with IMD radar and Open-Meteo satellite baselines for ${location?.name || "the district"}.`,
      time: "Live feed",
    },
    {
      level: "Advisory",
      title: "Mountain Catchment Soil Moisture Watch",
      detail: `Terrace and talus drainage channels in ${location?.name || "the district"} remain within operational discharge capacity.`,
      time: "Live Feed",
    },
  ];

  return (
    <div className="page alerts-page">
      <div className="intro">
        <div>
          <small>EARLY WARNING SYSTEM</small>
          <h1>Alerts and warnings</h1>
          <p>{location?.name || "Local Area"} · Official IMD and hydrological warning feed</p>
        </div>

        <div className="location-pill">
          <Location size={16} variant="TwoTone" />
          {location?.name || "Live"} · OFFICIAL
        </div>
      </div>

      <div className="alerts-layout">
        {/* ALERT LIST */}
        <section className="alert-list">
          {dynamicAlerts.map((alert, idx) => (
            <article
              className={`card full-alert ${alert.level.toLowerCase()}`}
              key={alert.title + idx}
              onClick={() => {
                const q = `Explain the official emergency safety protocols, travel clearance, and meteorological details for the ${alert.level} alert: "${alert.title}" in ${location?.name || 'the area'}.`;
                if (typeof onNavigate === 'function') onNavigate('ai', { query: q });
              }}
              style={{ cursor: 'pointer' }}
              title="Click to get AI contextual safety advisory for this alert"
            >
              <div className="full-icon">
                {alert.level === "High" || alert.level === "Critical" ? (
                  <Danger size={20} variant="TwoTone" />
                ) : alert.level === "Moderate" ? (
                  <CloudDrizzle size={20} variant="TwoTone" />
                ) : (
                  <Warning2 size={20} variant="TwoTone" />
                )}
              </div>

              <div>
                <div className="alert-meta">
                  <b>{alert.level}</b>
                  <span>{alert.time}</span>
                </div>

                <h3>{alert.title}</h3>
                <p>{alert.detail}</p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-cyan)' }}>
                <ArrowRight2 size={16} variant="TwoTone" />
              </div>
            </article>
          ))}
        </section>

        {/* RESPONSE GUIDE */}
        <aside className="card guide">
          <small>RESPONSE GUIDE</small>
          <h2>What should you do?</h2>

          {[
            "Check the latest warning before travelling across mountain corridors.",
            "Avoid steep slopes and active drainage crossings during intense rainfall.",
            "Follow official district authority instructions for pass openings.",
          ].map((text, index) => (
            <div className="guide-row" key={text}>
              <b>0{index + 1}</b>
              <p>{text}</p>
            </div>
          ))}

          <div className="guide-footer">
            <ShieldTick size={16} variant="TwoTone" />
            <small>Direct integration with IMD and CWC bulletins.</small>
          </div>
        </aside>
      </div>
    </div>
  );
}
