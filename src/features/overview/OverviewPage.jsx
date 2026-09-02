import { Location, Danger, ArrowRight2, Cpu, MessageText, Activity } from "iconsax-react";
import { RiskMap } from "../../components/maps/RiskMap";
import { WeatherCard } from "./WeatherCard";
import { RiskCards } from "./RiskCards";

export function OverviewPage({ location, data, setActive }) {
  const primaryRisk = [...data.risks].sort((a, b) => b.score - a.score)[0];

  return (
    <div className="page">
      <div className="situation-header">
        <div>
          <small className="eyebrow">CURRENT SITUATION</small>
          <h1>{location.name}</h1>
          <p>{location.region} · Elevated environmental risk</p>
        </div>
        <div className="situation-signals">
          <span><b>{data.alerts.length}</b> ACTIVE ALERTS</span>
          <span className="accent-signal"><i /> RAINFALL INCREASING</span>
          <span className="live-status"><i /> LIVE</span>
        </div>
      </div>

      <div className="overview-hero-grid">
        <section className="map-panel">
          <div className="panel-heading">
            <div><small className="eyebrow">PRIMARY INTELLIGENCE SURFACE</small><h2>Environmental risk map</h2></div>
            <span className="coordinate-readout">{location.lat.toFixed(4)}° N · {location.lon.toFixed(4)}° E</span>
          </div>
          <RiskMap location={location} risks={data.risks} />
        </section>

        <WeatherCard weather={data.weather} />
      </div>

      <RiskCards risks={data.risks} primaryRisk={primaryRisk} />

      <div className="overview-lower-grid">
        <section className="intel-section alerts-section">
          <div className="panel-heading compact-heading">
            <div>
              <small className="eyebrow">ACTIVE ALERTS</small>
              <h2>What needs attention <sup>{data.alerts.length}</sup></h2>
            </div>
            <button className="text-action" onClick={() => setActive("alerts")}>
              View all <ArrowRight2 size={14} variant="TwoTone" />
            </button>
          </div>

          {data.alerts.map((alert) => (
            <div className="alert-row" key={alert.title}>
              <i className={`severity ${alert.level.toLowerCase()}`} />
              <div><strong>{alert.title}</strong><span>{location.name} · {alert.time}</span><p>{alert.detail}</p></div>
              <ArrowRight2 size={16} variant="TwoTone" />
            </div>
          ))}
        </section>

        <section className="intel-section situation-brief">
          <div className="panel-heading compact-heading">
            <div><small className="eyebrow">AI SITUATION BRIEF</small><h2>{primaryRisk.name} risk is increasing</h2></div>
            <Cpu size={19} variant="TwoTone" />
          </div>
          <p>{primaryRisk.detail}. Current rainfall probability is {data.weather.rainfall}% and humidity is {data.weather.humidity}%, so exposed areas need closer monitoring.</p>
          <div className="brief-data">
            <span><b>{primaryRisk.score}/100</b><small>RISK</small></span>
            <span><b>{data.weather.rainfall}%</b><small>RAIN PROBABILITY</small></span>
            <span><b>↑</b><small>TREND</small></span>
          </div>
          <button className="text-action" onClick={() => setActive("ai")}><MessageText size={15} variant="TwoTone" /> Ask WeatherGPT <ArrowRight2 size={14} variant="TwoTone" /></button>
        </section>
      </div>

      <div className="decision-strip">
        <Activity size={18} variant="TwoTone" />
        <div><small className="eyebrow">NEXT ACTION</small><strong>Monitor vulnerable slopes and low-lying areas.</strong></div>
        <button className="text-action" onClick={() => setActive("risk")}>Open risk analysis <ArrowRight2 size={15} variant="TwoTone" /></button>
      </div>
    </div>
  );
}
