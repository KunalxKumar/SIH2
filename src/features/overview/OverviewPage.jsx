import { Location, Danger, ArrowRight2, Cpu, MessageText } from "iconsax-react";
import { RiskMap } from "../../components/maps/RiskMap";
import { WeatherCard } from "./WeatherCard";
import { RiskCards } from "./RiskCards";

export function OverviewPage({ location, data, setActive }) {
  return (
    <div className="page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>SITUATIONAL AWARENESS</small>
          <h1>Disaster & weather intelligence</h1>
          <p>
            Understand how current and forecast conditions may affect people,
            infrastructure and agriculture.
          </p>
        </div>

        <div className="location-pill">
          <Location size={16} variant="TwoTone" />
          <b>{location.name}</b>, {location.region}
        </div>
      </div>

      {/* MAP + WEATHER */}
      <div className="overview-grid">
        <section className="card map-card">
          <div className="card-head">
            <div>
              <small>LIVE GIS</small>
              <h2>Risk map</h2>
            </div>

            <span className="live">
              <i />
              Live
            </span>
          </div>

          <RiskMap location={location} risks={data.risks} />
        </section>

        <WeatherCard weather={data.weather} />
      </div>

      {/* RISK ASSESSMENT */}
      <RiskCards risks={data.risks} />

      {/* ALERTS + AI */}
      <div className="bottom-grid">
        {/* ACTIVE ALERTS PREVIEW */}
        <section className="card">
          <div className="section-head compact">
            <div>
              <small>ACTIVE ALERTS</small>
              <h2>What needs attention</h2>
            </div>
            <button onClick={() => setActive("alerts")}>
              View all
              <ArrowRight2 size={14} variant="TwoTone" />
            </button>
          </div>

          {data.alerts.map((alert) => (
            <div className="alert-row" key={alert.title}>
              <i className={`severity ${alert.level.toLowerCase()}`} />
              <div>
                <strong>{alert.title}</strong>
                <span>{alert.time}</span>
                <p>{alert.detail}</p>
              </div>
              <ArrowRight2 size={16} variant="TwoTone" />
            </div>
          ))}
        </section>

        {/* AI ADVISOR PREVIEW */}
        <section className="card advisor">
          <div className="advisor-title">
            <div className="ai-icon">
              <Cpu size={20} variant="TwoTone" />
            </div>
            <div>
              <small>AI ADVISOR</small>
              <h2>Ask about this location</h2>
            </div>
          </div>
          <p>
            Ask whether travel is safe, what hazards are developing, or how weather
            may affect farming.
          </p>
          <button onClick={() => setActive("ai")}>
            <MessageText size={18} variant="TwoTone" />
            <span>Will it be safe to travel to {location.name} tomorrow?</span>
            <ArrowRight2 size={16} variant="TwoTone" />
          </button>
        </section>
      </div>

      {/* DECISION SIGNAL */}
      <div className="decision">
        <Danger size={22} variant="TwoTone" />
        <div>
          <small>CURRENT DECISION SIGNAL</small>
          <strong>
            Conditions require caution for exposed slopes and low-lying areas.
          </strong>
        </div>

        <button onClick={() => setActive("risk")}>
          Open risk analysis
          <ArrowRight2 size={16} variant="TwoTone" />
        </button>
      </div>
    </div>
  );
}
