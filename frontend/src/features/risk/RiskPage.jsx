'use client';
import { useState } from "react";
import dynamic from "next/dynamic";
import { Location, ArrowRight2 } from "iconsax-react";

const FullRiskMap = dynamic(
  () => import("../../components/Map/RiskMap").then((m) => m.RiskMap),
  {
    ssr: false,
    loading: () => (
      <div className="map-shell large-map" style={{ minHeight: "640px", display: "grid", placeItems: "center", background: "var(--surface-muted)", borderRadius: "16px" }}>
        <div style={{ color: "var(--text-muted)", fontSize: "13px", fontFamily: "var(--font-data)" }}>
          INITIALIZING GIS SPATIAL RISK ENGINE...
        </div>
      </div>
    ),
  }
);

export function RiskPage({ location, risks = [], setActive, onNavigate, focusTarget }) {
  const currentDistrict = {
    name: location?.name || "Dehradun",
    lat: location?.lat || 30.3165,
    lon: location?.lon || 78.0322,
    elevation: location?.region || "High",
    flood_prone: true,
    landslide_prone: true,
  };

  const handleAskAboutDistrict = (districtName, hazard) => {
    const prompt = `Provide a comprehensive disaster risk and telemetry brief for ${districtName} focusing on ${hazard || 'current hazards and safety recommendations'}.`;
    if (typeof onNavigate === "function") {
      onNavigate("ai", { query: prompt });
    } else if (typeof setActive === "function") {
      setActive("ai");
    }
  };

  return (
    <div className="page" style={{ paddingBottom: "80px" }}>
      <div className="intro">
        <div>
          <small>GIS SPATIAL TELEMETRY</small>
          <h1>Risk map</h1>
          <p>{location?.name || "Uttarakhand"} · Live environmental hazard & transit intelligence</p>
        </div>

        <div className="location-pill">
          <Location size={16} variant="TwoTone" />
          {location?.name || "Live"} · TELEMETRY
        </div>
      </div>

      {/* FULL INTERACTIVE GIS MAP */}
      <section className="card" style={{ padding: "8px", borderRadius: "16px", overflow: "hidden", minHeight: "680px" }}>
        <FullRiskMap
          currentDistrict={currentDistrict}
          onAskAboutDistrict={handleAskAboutDistrict}
          focusTarget={focusTarget}
        />
      </section>

      {/* RISK SUMMARY CARDS */}
      <div className="risk-summary-head" style={{ marginTop: "24px" }}><small>LOCAL RISK SUMMARY</small></div>
      <div className="analysis-grid risk-summary-grid">
        {risks.map((risk) => {
          const Icon = risk.icon || Location;
          return (
            <div className="card analysis" key={risk.name}>
              <div className={`risk-icon ${(risk.level || "info").toLowerCase()}`}>
                <Icon size={20} variant="TwoTone" />
              </div>

              <div>
                <small>{(risk.name || "Hazard").toUpperCase()}</small>
                <h3>{risk.score ?? 0}/100</h3>
                <b className={`risk-level ${(risk.level || "info").toLowerCase()}`}>{risk.level || "Normal"}</b>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
