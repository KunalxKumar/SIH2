import { MapPin, ShieldAlert, ChevronRight } from "lucide-react";
import { RiskMap } from "../../components/maps/RiskMap";
import { WeatherCard } from "./WeatherCard";
import { RiskCards } from "./RiskCards";
import { AlertsPreview } from "./AlertsPreview";
import { AdvisorPreview } from "./AdvisorPreview";

export function OverviewPage({ location, data, setActive }) {
  return (
    <div className="page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>SITUATIONAL AWARENESS</small>
          <h1>Disaster & weather intelligence</h1>
          <p>
            Understand how current and forecast conditions may affect people,
            infrastructure and agriculture.
          </p>
        </div>

        <div className="location-pill">
          <MapPin size={15} />
          <b>{location.name}</b>, {location.region}
        </div>
      </div>

      {/* MAP + WEATHER */}
      <div className="overview-grid">
        <section className="card map-card">
          <div className="card-head">
            <div>
              <small>LIVE GIS</small>
              <h2>Risk map</h2>
            </div>

            <span className="live">
              <i />
              Live
            </span>
          </div>

          <RiskMap location={location} risks={data.risks} />
        </section>

        <WeatherCard weather={data.weather} />
      </div>

      {/* RISK ASSESSMENT */}
      <RiskCards risks={data.risks} />

      {/* ALERTS + AI */}
      <div className="bottom-grid">
        <AlertsPreview alerts={data.alerts} setActive={setActive} />
        <AdvisorPreview location={location} setActive={setActive} />
      </div>

      {/* DECISION SIGNAL */}
      <div className="decision">
        <ShieldAlert size={20} />
        <div>
          <small>CURRENT DECISION SIGNAL</small>
          <strong>
            Conditions require caution for exposed slopes and low-lying areas.
          </strong>
        </div>

        <button onClick={() => setActive("risk")}>
          Open risk analysis
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
