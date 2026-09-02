import { ChevronRight } from "lucide-react";

export function AlertsPreview({ alerts, setActive }) {
  return (
    <section className="card">
      <div className="section-head compact">
        <div>
          <small>ACTIVE ALERTS</small>
          <h2>What needs attention</h2>
        </div>

        <button onClick={() => setActive("alerts")}>
          View all
          <ChevronRight size={14} />
        </button>
      </div>

      {alerts.map((alert) => (
        <div className="alert-row" key={alert.title}>
          <i className={`severity ${alert.level.toLowerCase()}`} />

          <div>
            <strong>{alert.title}</strong>
            <span>{alert.time}</span>
            <p>{alert.detail}</p>
          </div>

          <ChevronRight size={16} />
        </div>
      ))}
    </section>
  );
}
