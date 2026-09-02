import { useState } from "react";
import { Location, ArrowRight2 } from "iconsax-react";
import { RiskMap } from "../../components/maps/RiskMap";

export function RiskPage({ location, risks }) {
  const [layer, setLayer] = useState("Risk");
  const [selectedRisk, setSelectedRisk] = useState(null);

  const layers = ["Risk", "Rainfall", "Terrain", "Exposure"];

  return (
    <div className="page">
      <div className="intro">
        <div>
          <small>GIS DECISION SUPPORT</small>
          <h1>Risk map</h1>
          <p>{location.name} · Live environmental risk</p>
        </div>

        <div className="location-pill"><Location size={16} variant="TwoTone" />{location.name} · LIVE</div>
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
        <RiskMap location={location} risks={risks} large />
      </section>

      <div className="risk-summary-head"><small>RISK SUMMARY</small></div>
      <div className="analysis-grid risk-summary-grid">
        {risks.map((risk) => {
          const Icon = risk.icon;

          return (
            <button className={`card analysis ${selectedRisk?.name === risk.name ? "selected" : ""}`} key={risk.name} onClick={() => setSelectedRisk(selectedRisk?.name === risk.name ? null : risk)}>
              <div className={`risk-icon ${risk.level.toLowerCase()}`}>
                <Icon size={20} variant="TwoTone" />
              </div>

              <div>
                <small>{risk.name.toUpperCase()}</small>
                <h3>{risk.score}/100</h3>
                <b className={`risk-level ${risk.level.toLowerCase()}`}>{risk.level}</b>
              </div>
              {selectedRisk?.name === risk.name && <div className="risk-detail"><small>SELECTED RISK</small><span>View analysis <ArrowRight2 size={14} variant="TwoTone" /></span></div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
