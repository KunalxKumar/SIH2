'use client';
import dynamic from "next/dynamic";
import { Location, Danger, ArrowRight2, Cpu, MessageText, Activity } from "iconsax-react";
import { WeatherCard } from "./WeatherCard";
import { RiskCards } from "./RiskCards";

const RiskMap = dynamic(
  () => import("../../components/maps/RiskMap").then((m) => m.RiskMap),
  {
    ssr: false,
    loading: () => (
      <div className="map-shell">
        <div
          className="map-container"
          style={{
            minHeight: "380px",
            background: "var(--surface-muted)",
            display: "grid",
            placeItems: "center",
            color: "var(--text-muted)",
            fontSize: "12px",
            fontFamily: "var(--font-data)",
          }}
        >
          LOADING GIS RISK MAP...
        </div>
      </div>
    ),
  }
);

export function OverviewPage({ location, data, setActive, onNavigate }) {
  const primaryRisk =
    data.risks.reduce((max, r) => (r.score > max.score ? r : max), data.risks[0]) || {
      name: "Landslide",
      score: 55,
      level: "Medium",
    };

  const nav = onNavigate || ((s) => setActive(s));

  return (
    <div className="page overview-page">
      <div className="intro">
        <div>
          <small>SITUATION OVERVIEW</small>
          <h1>Operations desk</h1>
          <p>{location.name} · Real-time telemetry feed and decision engine</p>
        </div>

        <div className="location-pill">
          <Location size={16} variant="TwoTone" />
          {location.name}
        </div>
      </div>

      <div className="overview-upper-grid">
        <section className="intel-section map-preview-section">
          <div className="panel-heading compact-heading">
            <div>
              <small className="eyebrow">SPATIAL INTEL</small>
              <h2>Regional risk map</h2>
            </div>
            <button
              type="button"
              className="text-action"
              onClick={() => nav("risk")}
              style={{ cursor: "pointer" }}
            >
              Expand GIS map <ArrowRight2 size={14} variant="TwoTone" />
            </button>
          </div>
          <RiskMap location={location} risks={data.risks} />
        </section>

        <WeatherCard weather={data.weather} />
      </div>

      <RiskCards
        risks={data.risks}
        primaryRisk={primaryRisk}
        setActive={setActive}
        onNavigate={nav}
      />

      <div className="overview-lower-grid">
        <section className="intel-section alerts-section">
          <div className="panel-heading compact-heading">
            <div>
              <small className="eyebrow">ACTIVE ALERTS</small>
              <h2>What needs attention <sup>{data.alerts.length}</sup></h2>
            </div>
            <button
              type="button"
              className="text-action"
              onClick={() => nav("alerts")}
              style={{ cursor: "pointer" }}
            >
              View all <ArrowRight2 size={14} variant="TwoTone" />
            </button>
          </div>

          {data.alerts.map((alert) => (
            <div
              className="alert-row"
              key={alert.title}
              onClick={() => nav("alerts", { alert })}
              style={{ cursor: "pointer" }}
              title="Click to view alert details"
            >
              <i className={`severity ${alert.level.toLowerCase()}`} />
              <div><strong>{alert.title}</strong><span>{location.name} · {alert.time}</span><p>{alert.detail}</p></div>
              <ArrowRight2 size={16} variant="TwoTone" />
            </div>
          ))}
        </section>

        <section className="intel-section situation-brief">
          <div className="panel-heading compact-heading">
            <div><small className="eyebrow">AI SITUATION BRIEF</small><h2>{primaryRisk.name} risk is {primaryRisk.score > 60 ? "elevated" : "nominal"}</h2></div>
            <Cpu size={19} variant="TwoTone" />
          </div>
          <p>{primaryRisk.name} risk is {primaryRisk.score > 60 ? "elevated" : "at baseline"}. Rain probability is {data.weather.rainfall}% and humidity is {data.weather.humidity}%.</p>
          <div className="brief-data">
            <span><b>{primaryRisk.score}/100</b><small>RISK</small></span>
            <span><b>{data.weather.rainfall}%</b><small>RAIN PROBABILITY</small></span>
            <span><b>{data.weather.rainfall > 50 ? "↑" : "→"}</b><small>TREND</small></span>
          </div>
          <button
            type="button"
            className="text-action"
            onClick={() =>
              nav("ai", {
                query: `Provide an immediate situation brief for ${primaryRisk.name} risk in ${location.name}. Current score is ${primaryRisk.score}/100 and rain probability is ${data.weather.rainfall}%.`,
              })
            }
            style={{ cursor: "pointer" }}
          >
            <MessageText size={15} variant="TwoTone" /> Ask WeatherGPT <ArrowRight2 size={14} variant="TwoTone" />
          </button>
        </section>
      </div>

      <div className="decision-strip">
        <Activity size={18} variant="TwoTone" />
        <div>
          <small className="eyebrow">NEXT ACTION</small>
          <strong>
            {primaryRisk.score >= 60
              ? `Monitor vulnerable ${primaryRisk.name.toLowerCase()} terrain and drainage channels.`
              : `Conditions stable across ${location.name}. Regular monitoring is maintained.`}
          </strong>
        </div>
        <button
          type="button"
          className="text-action"
          onClick={() => nav("risk", { hazard: primaryRisk.name.toLowerCase() })}
          style={{ cursor: "pointer" }}
        >
          Open risk analysis <ArrowRight2 size={15} variant="TwoTone" />
        </button>
      </div>
    </div>
  );
}
