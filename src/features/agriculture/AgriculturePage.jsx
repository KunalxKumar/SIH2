import { Leaf, Sprout, CloudRain, Droplets, Thermometer, Wind, ChevronRight, AlertTriangle } from "lucide-react";
import { cropsData } from "../../data/demoData";

export function AgriculturePage({ location }) {
  const fieldConditions = [
    [CloudRain, "Rainfall", "18 mm"],
    [Droplets, "Humidity", "82%"],
    [Thermometer, "Temperature", "28°C"],
    [Wind, "Wind", "14 km/h"],
  ];

  return (
    <div className="page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>FARM DECISION SUPPORT</small>
          <h1>Agriculture advisory</h1>
          <p>
            Translate weather and environmental conditions into practical crop
            and field decisions.
          </p>
        </div>

        <div className="location-pill">
          <Leaf size={15} />
          {location.name}
        </div>
      </div>

      {/* FARM SUMMARY */}
      <div className="farm-grid">
        <div className="card farm-highlight">
          <div className="farm-icon">
            <Sprout size={23} />
          </div>

          <small>RECOMMENDED FOCUS</small>
          <h2>Rice</h2>
          <b>Good suitability</b>
          <p>
            Current rainfall and temperature are compatible with rice, subject to
            local soil and water conditions.
          </p>
        </div>

        <div className="card conditions">
          <small>FIELD CONDITIONS</small>
          <h2>Current signals</h2>

          {fieldConditions.map(([Icon, label, value]) => (
            <div key={label}>
              <Icon size={16} />
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </div>

      {/* CROP OUTLOOK */}
      <div className="section-head standalone">
        <div>
          <small>CROP OUTLOOK</small>
          <h2>Seasonal recommendations</h2>
        </div>
      </div>

      <div className="crop-grid">
        {cropsData.map(([name, status, description]) => (
          <article className="card crop" key={name}>
            <div className="crop-top">
              <div className="crop-icon">
                <Sprout size={17} />
              </div>
              <span className={status.toLowerCase()}>{status}</span>
            </div>

            <h3>{name}</h3>
            <p>{description}</p>

            <div>
              View advisory
              <ChevronRight size={14} />
            </div>
          </article>
        ))}
      </div>

      {/* NOTE */}
      <div className="note">
        <AlertTriangle size={17} />
        <span>
          These are frontend placeholders. Connect your team's soil, crop,
          rainfall and forecast models to make the advisory location-specific.
        </span>
      </div>
    </div>
  );
}
