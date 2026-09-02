import { useState } from "react";
import { MapPin, Globe2 } from "lucide-react";
import { RiskMap } from "../../components/maps/RiskMap";

export function RiskPage({ location, risks }) {
  const [layer, setLayer] = useState("Risk");

  const layers = ["Risk", "Rainfall", "Terrain", "Exposure"];

  return (
    <div className="page">
      <div className="intro">
        <div>
          <small>GIS DECISION SUPPORT</small>
          <h1>Risk map</h1>
          <p>
            Combine location, terrain and forecast signals to understand where
            hazards may intensify.
          </p>
        </div>

        <div className="location-pill">
          <MapPin size={15} />
          {location.name}
        </div>
      </div>

      {/* MAP TABS */}
      <div className="tabs">
        {layers.map((item) => (
          <button
            key={item}
            className={layer === item ? "active" : ""}
            onClick={() => setLayer(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {/* LARGE MAP */}
      <section className="card large-map">
        <div className="card-head">
          <div>
            <small>ACTIVE LAYER</small>
            <h2>{layer} intelligence</h2>
          </div>

          <span className="chip">
            <Globe2 size={13} />
            GIS
          </span>
        </div>

        <RiskMap location={location} risks={risks} large />
      </section>

      {/* RISK ANALYSIS */}
      <div className="analysis-grid">
        {risks.map((risk) => {
          const Icon = risk.icon;

          return (
            <div className="card analysis" key={risk.name}>
              <div className={`risk-icon ${risk.level.toLowerCase()}`}>
                <Icon size={18} />
              </div>

              <div>
                <small>{risk.name.toUpperCase()}</small>
                <h3>{risk.score}/100</h3>
                <p>
                  {risk.detail}. Your backend can calculate this using rainfall
                  intensity, slope, soil moisture, land cover, drainage and
                  exposure.
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
