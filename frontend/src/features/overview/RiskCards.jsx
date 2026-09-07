'use client';
import { ArrowRight2 } from "iconsax-react";

export function RiskCards({ risks, primaryRisk, setActive, onNavigate }) {
  const trendText =
    primaryRisk.score >= 65
      ? "↑ increasing"
      : primaryRisk.score >= 35
      ? "→ steady"
      : "↓ nominal";

  const handleGoToRisk = (hazardName) => {
    const hazard = (hazardName || primaryRisk.name).toLowerCase();
    if (typeof onNavigate === "function") {
      onNavigate("risk", { hazard });
    } else if (typeof setActive === "function") {
      setActive("risk");
    }
  };

  return (
    <section className="risk-overview">
      <div className="panel-heading section-heading">
        <div><small className="eyebrow">ENVIRONMENTAL RISK</small><h2>Primary hazard</h2></div>
        <button
          type="button"
          className="text-action"
          onClick={() => handleGoToRisk()}
          style={{ cursor: "pointer" }}
        >
          Detailed analysis <ArrowRight2 size={14} variant="TwoTone" />
        </button>
      </div>

      <div className="risk-hierarchy">
        <article
          className={`primary-risk ${primaryRisk.level.toLowerCase()}`}
          onClick={() => handleGoToRisk()}
          style={{ cursor: "pointer" }}
          title="Click to view detailed GIS telemetry"
        >
          <div className="risk-primary-copy">
            <small className="eyebrow">PRIMARY HAZARD</small>
            <h3>{primaryRisk.name}</h3>
            <span className={`risk-level ${primaryRisk.level.toLowerCase()}`}>{primaryRisk.level}</span>
          </div>
          <div className="primary-score"><strong>{primaryRisk.score}</strong><span>/100</span></div>
          <div className="risk-trend">{trendText}</div>
          <div className="risk-bar"><i style={{ width: `${primaryRisk.score}%` }} /></div>
        </article>
        <div className="secondary-risks">
          {risks.filter((risk) => risk !== primaryRisk).map((risk) => {
            const Icon = risk.icon;

            return (
              <article
                className="secondary-risk"
                key={risk.name}
                onClick={() => handleGoToRisk(risk.name)}
                style={{ cursor: "pointer" }}
                title={`Click to inspect ${risk.name} on GIS Risk Map`}
              >
                <Icon size={17} variant="TwoTone" />
                <strong>{risk.name}</strong>
                <span className={`risk-level ${risk.level.toLowerCase()}`}>{risk.level}</span>
                <b>{risk.score}</b>
                <div className="risk-bar"><i style={{ width: `${risk.score}%` }} /></div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
