import {
  NotificationBing,
  CloudDrizzle,
  Danger,
  Warning2,
  ArrowRight2,
  ShieldTick,
} from "iconsax-react";

const STATIC_ALERTS = [
  {
    level: "Watch",
    title: "Road visibility may reduce",
    detail: "Rain and low cloud may affect hill roads and travel visibility.",
    time: "Next 6 hours",
  },
  {
    level: "Information",
    title: "Forecast model update",
    detail: "The next forecast cycle can change the hazard outlook as new observations arrive.",
    time: "Model cycle",
  },
];

export function AlertsPage({ location, alerts }) {
  const list = [...alerts, ...STATIC_ALERTS];

  return (
    <div className="page">
      {/* HEADER */}
      <div className="intro">
        <div>
          <small>EARLY WARNING</small>
          <h1>Alerts & warnings</h1>
          <p>
            Prioritised warnings for {location.name}, organised by urgency and
            expected impact.
          </p>
        </div>

        <div className="alert-summary">
          <b>2</b>
          <span>priority alerts</span>
        </div>
      </div>

      <div className="alert-layout">
        {/* ALERT LIST */}
        <section className="card">
          <div className="card-head">
            <div>
              <small>LIVE FEED</small>
              <h2>Active warnings</h2>
            </div>
            <NotificationBing size={20} variant="TwoTone" />
          </div>

          {list.map((alert, index) => (
            <article
              className={`full-alert ${alert.level.toLowerCase()}`}
              key={alert.title}
            >
              <div className="full-icon">
                {index === 0 ? (
                  <CloudDrizzle size={20} variant="TwoTone" />
                ) : index === 1 ? (
                  <Danger size={20} variant="TwoTone" />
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

              <ArrowRight2 size={16} variant="TwoTone" />
            </article>
          ))}
        </section>

        {/* RESPONSE GUIDE */}
        <aside className="card guide">
          <small>RESPONSE GUIDE</small>
          <h2>What should you do?</h2>

          {[
            "Check the latest warning before travelling.",
            "Avoid steep slopes and water crossings during intense rainfall.",
            "Follow official local evacuation or road-closure instructions.",
          ].map((text, index) => (
            <div className="guide-row" key={text}>
              <b>0{index + 1}</b>
              <span>{text}</span>
            </div>
          ))}

          <button className="primary">
            Acknowledge alerts
            <ShieldTick size={16} variant="TwoTone" />
          </button>
        </aside>
      </div>
    </div>
  );
}
