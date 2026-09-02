import { ArrowRight2 } from "iconsax-react";

export function RiskCards({ risks }) {
  return (
    <section>
      <div className="section-head">
        <div>
          <small>RISK ASSESSMENT</small>
          <h2>Environmental hazards</h2>
        </div>

        <button>
          Detailed analysis
          <ArrowRight2 size={14} variant="TwoTone" />
        </button>
      </div>

      <div className="risk-grid">
        {risks.map((risk) => {
          const Icon = risk.icon;

          return (
            <article className="risk-card" key={risk.name}>
              {/* ICON */}
              <div className={`risk-icon ${risk.level.toLowerCase()}`}>
                <Icon size={20} variant="TwoTone" />
              </div>

              {/* NAME + LEVEL */}
              <div className="risk-name">
                <span>{risk.name}</span>
                <b className={risk.level.toLowerCase()}>{risk.level}</b>
              </div>

              {/* SCORE */}
              <div className="score">
                <strong>{risk.score}</strong>
                <span>/100</span>
              </div>

              {/* PROGRESS BAR */}
              <div className="bar">
                <i
                  style={{
                    width: `${risk.score}%`,
                  }}
                />
              </div>

              <small>{risk.detail}</small>
            </article>
          );
        })}
      </div>
    </section>
  );
}
