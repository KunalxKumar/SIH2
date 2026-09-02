import { Calendar, Activity } from "iconsax-react";
import { climateMonths, climateMetrics } from "../../data/demoData";

export function ClimatePage({ location }) {
  return (
    <div className="page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>HISTORICAL INTELLIGENCE</small>
          <h1>Climate analysis</h1>
          <p>
            Use historical patterns to put current hazards and future forecasts
            into context.
          </p>
        </div>

        <div className="location-pill">
          <Calendar size={16} variant="TwoTone" />
          {location.name}
        </div>
      </div>

      {/* METRICS */}
      <div className="metric-grid">
        {climateMetrics.map(([label, value, unit, description]) => (
          <div className="card metric" key={label}>
            <span>{label}</span>
            <strong>
              {value}
              <small>{unit}</small>
            </strong>
            <b>{description}</b>
          </div>
        ))}
      </div>

      {/* CLIMATE CHART */}
      <section className="card climate-chart">
        <div className="card-head">
          <div>
            <small>RAINFALL PATTERN</small>
            <h2>Historical monthly rainfall</h2>
          </div>
          <Activity size={20} variant="TwoTone" />
        </div>

        <div className="chart">
          {climateMonths.map(([month, value]) => (
            <div key={month}>
              <i
                style={{
                  height: `${value}%`,
                }}
              />
              <span>{month}</span>
            </div>
          ))}
        </div>
      </section>

      {/* INSIGHTS */}
      <div className="insight-grid">
        <div className="card insight">
          <small>TREND</small>
          <h3>Monsoon concentration</h3>
          <p>
            Most annual rainfall is concentrated between June and September,
            making rainfall intensity a key input for flood and slope-risk
            models.
          </p>
        </div>

        <div className="card insight">
          <small>MODEL INPUT</small>
          <h3>Historical context</h3>
          <p>
            Backend climate analysis can compare the current forecast against
            historical percentiles to flag unusual conditions.
          </p>
        </div>
      </div>
    </div>
  );
}
