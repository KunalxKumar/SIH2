import { ArrowRight2 } from "iconsax-react";

export function RiskCards({ risks, primaryRisk }) {
  return (
    <section className="risk-overview">
      <div className="panel-heading section-heading">
        <div><small className="eyebrow">ENVIRONMENTAL RISK</small><h2>Primary hazard</h2></div>
        <button className="text-action">Detailed analysis <ArrowRight2 size={14} variant="TwoTone" /></button>
      </div>

      <div className="risk-hierarchy">
        <article className={`primary-risk ${primaryRisk.level.toLowerCase()}`}>
          <div className="risk-primary-copy"><small className="eyebrow">PRIMARY HAZARD</small><h3>{primaryRisk.name}</h3><span className={`risk-level ${primaryRisk.level.toLowerCase()}`}>{primaryRisk.level}</span></div>
          <div className="primary-score"><strong>{primaryRisk.score}</strong><span>/100</span></div>
          <div className="risk-trend">↑ increasing · <span>{primaryRisk.detail}</span></div>
          <div className="risk-bar"><i style={{ width: `${primaryRisk.score}%` }} /></div>
        </article>
        <div className="secondary-risks">
        {risks.filter((risk) => risk !== primaryRisk).map((risk) => {
          const Icon = risk.icon;

          return (
            <article className="secondary-risk" key={risk.name}>
              <Icon size={17} variant="TwoTone" />
              <strong>{risk.name}</strong><span className={`risk-level ${risk.level.toLowerCase()}`}>{risk.level}</span><b>{risk.score}</b>
              <div className="risk-bar"><i style={{ width: `${risk.score}%` }} /></div>
            </article>
          );
        })}
        </div>
      </div>
    </section>
  );
}
