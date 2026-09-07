'use client';
import { useState } from "react";
import {
  Tree,
  CloudDrizzle,
  Drop,
  Activity,
  Wind2,
  ArrowRight2,
  Warning2,
  CloseCircle,
  Cpu,
  TickCircle,
} from "iconsax-react";
import { playSnick, playPop } from "../../utils/sound";

export function AgriculturePage({ location, data, onNavigate }) {
  const [selectedCrop, setSelectedCrop] = useState(null);

  const weather = data?.weather || {
    temperature: 28,
    humidity: 82,
    rainfall: 72,
    rainfallAmount: 18,
    wind: 14,
  };

  const rainMm = weather.rainfallAmount ?? (weather.rainfall > 50 ? 24 : 0);

  const fieldConditions = [
    [CloudDrizzle, "Rainfall", `${rainMm} mm`],
    [Drop, "Humidity", `${weather.humidity}%`],
    [Activity, "Temperature", `${weather.temperature}°C`],
    [Wind2, "Wind", `${weather.wind} km/h`],
  ];

  // Dynamic agronomic suitability matrix based on real-time environmental telemetry
  const isHighMoisture = rainMm > 15 || weather.humidity > 75;
  const isCold = weather.temperature < 15;
  const isHighWind = weather.wind > 25;

  const crops = [
    {
      id: "rice",
      name: "Rice (Paddy)",
      category: "Kharif Staple · Terrace Lowlands",
      status: isHighMoisture ? "Good" : "Moderate",
      statusClass: isHighMoisture ? "good" : "moderate",
      description: isHighMoisture
        ? "Soil moisture and humidity conditions support vegetative growth. Verify terrace drainage channels remain clear."
        : "Moderate suitability. Supplementary irrigation recommended to maintain required root immersion.",
      phRange: "5.5 - 6.8 (Slightly Acidic to Neutral)",
      tempRange: "22°C - 34°C",
      waterReq: "High (standing water 3-5 cm required)",
      telemetryImpact: rainMm > 15
        ? `Current 24h precipitation of ${rainMm} mm is favorable for terrace inundation. Ensure peripheral overflow spillways are unobstructed.`
        : "Current field moisture is moderate. Supplemental gravity-fed spring canal watering is recommended.",
      interventions: [
        "Inspect and reinforce downhill terrace bunds to prevent breach and slope soil loss.",
        "Monitor leaf tips for blast or brown spot fungus under humid, cloudy weather.",
        "Delay granular urea broadcasting if heavy rainfall is expected within 24 hours.",
      ],
      aiPrompt: `What are the immediate terrace irrigation, disease prevention, and fertilization advisories for Rice (Paddy) in ${location.name} given ${rainMm}mm rainfall and ${weather.humidity}% humidity?`,
    },
    {
      id: "maize",
      name: "Mountain Maize",
      category: "Hill Slope Cereal · Well-drained Loam",
      status: rainMm > 25 || isHighWind ? "Caution" : "Optimal",
      statusClass: rainMm > 25 || isHighWind ? "caution" : "optimal",
      description: rainMm > 25
        ? "Excessive moisture may induce root waterlogging. Postpone fertilizer broadcasting until runoff drains."
        : isHighWind
        ? `Elevated wind gusts (${weather.wind} km/h) create lodging risk on exposed slopes. Secure terrace stalks.`
        : "Well-suited under current moderate aeration and drained loam terrain.",
      phRange: "5.8 - 7.0 (Well-Drained Loam)",
      tempRange: "18°C - 28°C",
      waterReq: "Moderate (sensitive to standing water / root hypoxia)",
      telemetryImpact: rainMm > 25
        ? `High runoff (${rainMm} mm) risks root rot. Waterlogging beyond 24 hours stunts ear development.`
        : isHighWind
        ? `Gusty conditions (${weather.wind} km/h) increase mechanical stalk snap on outer terrace perimeters.`
        : "Moisture and soil aeration levels are in balance for active cob filling.",
      interventions: [
        "Perform earthing-up (ridging) around stalk bases to brace against slope winds.",
        "Excavate temporary 10-15 cm transverse runoff channels across sloped plots.",
        "Inspect lower leaf sheaths for turcicum blight spores during humid intervals.",
      ],
      aiPrompt: `Advise hill farmers in ${location.name} on slope drainage, wind lodging precautions, and crop protection for Maize under current conditions.`,
    },
    {
      id: "apple",
      name: "Apple Orchards",
      category: "Temperate Horticulture · Ridge Valleys",
      status: weather.humidity > 80 ? "Attention" : "Optimal",
      statusClass: weather.humidity > 80 ? "attention" : "optimal",
      description: weather.humidity > 80
        ? `High relative humidity (${weather.humidity}%) increases fungal scab risk. Plan preventive canopy aeration.`
        : "Standard fruit swelling cycle under favorable mountain temperatures.",
      phRange: "6.0 - 6.8 (Rich Organic Mountain Soil)",
      tempRange: "12°C - 24°C",
      waterReq: "Moderate (deep percolation, avoid tree collar pooling)",
      telemetryImpact: weather.humidity > 80
        ? `Relative humidity at ${weather.humidity}% creates prolonged leaf wetness favoring apple scab (Venturia inaequalis).`
        : "Ambient temperature supports steady carbohydrate transfer to maturing fruit clusters.",
      interventions: [
        "Apply protective contact bio-fungicide during brief sunny intervals.",
        "Prune dense inner canopy suckers to improve breeze circulation and solar drying.",
        "Clear vegetative weed mats around tree root collars to suppress fungal collar rot.",
      ],
      aiPrompt: `Provide orchard management and disease prevention guidance for Apple trees in ${location.name} under ${weather.humidity}% humidity and ${weather.temperature}°C.`,
    },
    {
      id: "pulses",
      name: "Mustard & Hill Pulses",
      category: "Oilseeds & Legumes (Gahat/Bhatt)",
      status: rainMm > 15 ? "Drainage Needed" : "Optimal",
      statusClass: rainMm > 15 ? "caution" : "optimal",
      description: rainMm > 15
        ? "Clear secondary terrace drainage channels to prevent root asphyxiation from standing water."
        : "Soil moisture profile is ideal for root development and rhizobial nodulation.",
      phRange: "6.0 - 7.5 (Neutral Mountain Loam)",
      tempRange: "15°C - 25°C",
      waterReq: "Low to Moderate",
      telemetryImpact: rainMm > 15
        ? `Standing surface pools cause seedling damping-off and root asphyxiation.`
        : "Residual capillary moisture provides good nourishment for active vegetative branching.",
      interventions: [
        "Clear boundary furrows to swiftly divert stormwater into main terrace drops.",
        "Incorporate Trichoderma bio-agent near plant root clusters if soil stays saturated.",
        "Postpone micronutrient foliar sprays until leaves are completely dry.",
      ],
      aiPrompt: `Advise on pulse/mustard field drainage and seedling fungal protection in ${location.name} for ${rainMm}mm precipitation.`,
    },
    {
      id: "wheat",
      name: "Mountain Wheat (Gehun)",
      category: "Rabi Cereal · Hillside Terraces",
      status: isCold ? "Attention" : "Optimal",
      statusClass: isCold ? "attention" : "optimal",
      description: isCold
        ? "Cool mountain temperatures. Monitor night frost risk across higher altitude ridges."
        : "Stable thermal and moisture conditions across hillside terraces.",
      phRange: "6.0 - 7.2 (Medium to Heavy Loam)",
      tempRange: "10°C - 22°C",
      waterReq: "Moderate (Crown Root Initiation / Tillering)",
      telemetryImpact: `Ambient temperature of ${weather.temperature}°C supports steady vegetative development.`,
      interventions: [
        "Maintain light evening sprinkler or furrow watering if sub-zero frost is forecast for ridges.",
        "Inspect retaining terrace stone walls for rodent burrows that cause collapse during saturation.",
        "Apply balanced N-P-K micronutrients according to localized soil tests.",
      ],
      aiPrompt: `What are the best agricultural management practices for mountain wheat in ${location.name} under current weather telemetry?`,
    },
  ];

  const handleAskAI = (crop, e) => {
    if (e) e.stopPropagation();
    playPop(820);
    if (typeof onNavigate === "function") {
      onNavigate("ai", { query: crop.aiPrompt });
    }
  };

  const handleOpenViewer = (crop) => {
    playSnick(950);
    setSelectedCrop(crop);
  };

  return (
    <div className="page agriculture-page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>AGROMETEOROLOGY & AGRONOMIC ADVISORY</small>
          <h1>Agriculture advisory</h1>
          <p>
            Dynamic soil, moisture, and crop-specific field guidance calibrated for {location.name}.
          </p>
        </div>

        <div className="field-summary">
          <Tree size={16} variant="TwoTone" />
          {location.name} · TERRACE CROPPING
        </div>
      </div>

      {/* CONDITIONS */}
      <div className="agriculture-grid">
        {fieldConditions.map(([Icon, title, value]) => (
          <div className="card field-stat" key={title}>
            <div className="field-icon">
              <Icon size={18} variant="TwoTone" />
            </div>

            <div>
              <small>{title}</small>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>

      {/* CROPS SECTION HEADER */}
      <div className="crop-head">
        <div>
          <small>CROP STATUS & AGRONOMIC TELEMETRY</small>
          <h2>Major seasonal crops</h2>
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Click any crop card or arrow to inspect agronomic parameters & ask AI Advisor
        </span>
      </div>

      {/* CROPS GRID */}
      <div className="crop-grid">
        {crops.map((crop) => (
          <article
            className="card crop"
            key={crop.id}
            onClick={() => handleOpenViewer(crop)}
            style={{ cursor: "pointer", transition: "transform 0.2s ease, border-color 0.2s ease" }}
            title={`Click to view agronomic telemetry & field interventions for ${crop.name}`}
          >
            <div className="crop-top">
              <div className="crop-icon">
                <Tree size={18} variant="TwoTone" />
              </div>
              <span className={crop.statusClass}>{crop.status}</span>
            </div>

            <h3>{crop.name}</h3>
            <small style={{ color: 'var(--text-muted)', fontSize: '0.72rem', display: 'block', marginBottom: '6px' }}>
              {crop.category}
            </small>
            <p>{crop.description}</p>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '10px', marginTop: '12px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: 'var(--accent-cyan)',
                  fontWeight: 600,
                  fontSize: '0.78rem',
                }}
              >
                Inspect Telemetry
                <ArrowRight2 size={13} variant="TwoTone" />
              </span>

              <button
                type="button"
                onClick={(e) => handleAskAI(crop, e)}
                title="Directly ask AI Advisor about this crop"
                style={{
                  background: 'rgba(2, 132, 199, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: '#7dd3fc',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Cpu size={12} variant="TwoTone" />
                <span>Ask AI ↗</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* NOTE */}
      <div className="note" style={{ marginTop: '24px' }}>
        <Warning2 size={18} variant="TwoTone" />
        <p>
          Advisories are synthesized dynamically from real-time meteorological observations.
          Field adjustments should always consider micro-topography, terrace gradient, and local soil drainage.
        </p>
      </div>

      {/* INTERACTIVE AGRONOMIC CROP DETAIL VIEWER MODAL */}
      {selectedCrop && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="agronomic-viewer-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setSelectedCrop(null)}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'var(--primary-subtle)',
                    color: 'var(--primary)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Tree size={24} variant="TwoTone" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 id="agronomic-viewer-title" style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--text)' }}>
                      {selectedCrop.name}
                    </h2>
                    <span className={selectedCrop.statusClass} style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '4px' }}>
                      {selectedCrop.status}
                    </span>
                  </div>
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    {selectedCrop.category} · {location.name}
                  </small>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCrop(null)}
                aria-label="Close viewer"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <CloseCircle size={22} variant="TwoTone" />
              </button>
            </div>

            {/* Agronomic Target Parameters Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
              <div style={{ background: 'var(--surface-muted)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.70rem', textTransform: 'uppercase', fontWeight: 600 }}>
                  Soil pH Range
                </small>
                <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.86rem', marginTop: '2px' }}>
                  {selectedCrop.phRange}
                </div>
              </div>

              <div style={{ background: 'var(--surface-muted)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.70rem', textTransform: 'uppercase', fontWeight: 600 }}>
                  Ideal Thermal Range
                </small>
                <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.86rem', marginTop: '2px' }}>
                  {selectedCrop.tempRange}
                </div>
              </div>

              <div style={{ background: 'var(--surface-muted)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.70rem', textTransform: 'uppercase', fontWeight: 600 }}>
                  Irrigation Need
                </small>
                <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.86rem', marginTop: '2px' }}>
                  {selectedCrop.waterReq}
                </div>
              </div>
            </div>

            {/* Live Telemetric Impact Assessment */}
            <div
              style={{
                background: 'rgba(6, 182, 212, 0.08)',
                border: '1px solid rgba(6, 182, 212, 0.25)',
                borderRadius: '10px',
                padding: '12px 16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-cyan)', fontWeight: 700, fontSize: '0.82rem' }}>
                <Activity size={16} variant="TwoTone" />
                <span>Live Environmental Telemetry Impact</span>
              </div>
              <p style={{ margin: '6px 0 0 0', fontSize: '0.80rem', color: 'var(--text)', lineHeight: 1.5 }}>
                {selectedCrop.telemetryImpact}
              </p>
            </div>

            {/* Actionable Interventions Checklist */}
            <div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text)' }}>
                Recommended Terrace Interventions
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {selectedCrop.interventions.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                      background: 'var(--surface-muted)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      lineHeight: 1.45,
                    }}
                  >
                    <TickCircle size={15} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span style={{ color: 'var(--text)' }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '6px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                onClick={() => handleAskAI(selectedCrop)}
                style={{
                  flex: 1,
                  background: 'var(--primary)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 16px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(2, 132, 199, 0.3)',
                }}
              >
                <Cpu size={16} variant="TwoTone" />
                <span>Ask WeatherGPT AI Advisor about {selectedCrop.name}</span>
                <ArrowRight2 size={14} />
              </button>

              <button
                type="button"
                onClick={() => setSelectedCrop(null)}
                style={{
                  background: 'var(--surface-muted)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  borderRadius: '8px',
                  padding: '10px 16px',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
