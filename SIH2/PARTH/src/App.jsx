import { useEffect, useMemo, useState, useRef } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import {
  Activity,
  AlertTriangle,
  Bell,
  Bot,
  Check,
  ChevronRight,
  CloudRain,
  Droplets,
  Gauge,
  Globe2,
  Leaf,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquare,
  Mountain,
  Navigation,
  Search,
  Settings as SettingsIcon,
  ShieldAlert,
  Sprout,
  Thermometer,
  Waves,
  Wind,
  X,
  Mic,
  Send,
  CalendarDays,
  Smartphone,
  Languages,
  Shield,
} from "lucide-react";

import "./App.css";


// ============================================================
// MAP CONFIGURATION
// ============================================================

const markerIcon = L.divIcon({
  className: "location-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});


// ============================================================
// LOCATIONS
// ============================================================

const locations = {
  Dehradun: {
    name: "Dehradun",
    region: "Uttarakhand",
    lat: 30.3165,
    lon: 78.0322,
  },

  Mussoorie: {
    name: "Mussoorie",
    region: "Uttarakhand",
    lat: 30.4598,
    lon: 78.0644,
  },

  Rishikesh: {
    name: "Rishikesh",
    region: "Uttarakhand",
    lat: 30.0869,
    lon: 78.2676,
  },
};


// ============================================================
// DEMO WEATHER / RISK DATA
// ============================================================

const demo = {
  weather: {
    temperature: 28,
    feelsLike: 29,
    rainfall: 72,
    rainfallAmount: 18,
    humidity: 82,
    wind: 14,
    pressure: 1006,
    visibility: 8.2,
  },

  risks: [
    {
      name: "Landslide",
      score: 82,
      level: "High",
      detail: "Slope and rainfall exposure",
      icon: Mountain,
    },

    {
      name: "Flood",
      score: 54,
      level: "Moderate",
      detail: "Drainage and rainfall load",
      icon: Waves,
    },

    {
      name: "Extreme rain",
      score: 76,
      level: "High",
      detail: "Heavy rainfall window",
      icon: CloudRain,
    },

    {
      name: "Storm",
      score: 22,
      level: "Low",
      detail: "No major storm signal",
      icon: Wind,
    },
  ],

  alerts: [
    {
      level: "High",
      title: "Heavy rainfall expected",
      detail: "18–42 mm may fall during the next 3 hours.",
      time: "Next 3 hours",
    },

    {
      level: "Moderate",
      title: "Landslide risk elevated",
      detail:
        "Steep terrain may become unstable after sustained rainfall.",
      time: "Tonight",
    },
  ],
};


// ============================================================
// LOCATION SEARCH
// Uses OpenStreetMap Nominatim
// ============================================================

async function searchLocation(query) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(
      query
    )}`
  );

  if (!response.ok) {
    throw new Error("Location search failed");
  }

  const data = await response.json();

  return data.map((item) => ({
    name: item.display_name.split(",")[0],

    region:
      item.display_name
        .split(",")
        .slice(1, 3)
        .join(",")
        .trim() || "India",

    lat: Number(item.lat),
    lon: Number(item.lon),

    displayName: item.display_name,
  }));
}


// ============================================================
// GPS
// ============================================================

async function getGPSLocation() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      reject,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  });
}

async function reverseGeocode(lat, lon) {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`);
    if (!response.ok) return "Current location";
    const data = await response.json();
    return data.name || data.address?.city || data.address?.town || data.address?.village || data.address?.county || "Current location";
  } catch (err) {
    return "Current location";
  }
}


// ============================================================
// MAP CONTROLLER
// ============================================================

function MapController({ position }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo(position, 11, {
      duration: 0.8,
    });
  }, [position, map]);

  return null;
}


// ============================================================
// RISK MAP
// ============================================================

function RiskMap({
  location,
  risks,
  large = false,
}) {
  const position = [location.lat, location.lon];

  const highestRisk = Math.max(
    ...risks.map((risk) => risk.score)
  );

  const isHighRisk = highestRisk > 70;

  return (
    <div
      className={`map-shell ${
        large ? "large-map" : ""
      }`}
    >

      <MapContainer
        center={position}
        zoom={11}
        scrollWheelZoom={true}
        className="map-container"
      >

        <MapController position={position} />

        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Circle
          center={position}
          radius={isHighRisk ? 15000 : 9000}
          pathOptions={{
            color: isHighRisk
              ? "#b84c46"
              : "#b58b34",

            fillColor: isHighRisk
              ? "#d66a5e"
              : "#d9b65b",

            fillOpacity: 0.1,
            weight: 2,
          }}
        />

        <Marker
          position={position}
          icon={markerIcon}
        >
          <Popup>
            <strong>{location.name}</strong>
            <br />
            Composite risk: {highestRisk}/100
          </Popup>
        </Marker>

      </MapContainer>


      {/* MAP LEGEND */}

      <div className="map-legend">

        <span>
          <i className="dot low" />
          Low
        </span>

        <span>
          <i className="dot moderate" />
          Moderate
        </span>

        <span>
          <i className="dot high" />
          High
        </span>

      </div>


      {/* GIS LABEL */}

      <div className="map-badge">
        <MapIcon size={13} />
        GIS risk layer
      </div>

    </div>
  );
}


// ============================================================
// SIDEBAR
// ============================================================

function Sidebar({
  active,
  setActive,
  open,
  setOpen,
}) {
  const items = [
    ["overview", "Overview", Navigation],
    ["risk", "Risk Map", ShieldAlert],
    ["alerts", "Alerts", AlertTriangle],
    ["agriculture", "Agriculture", Sprout],
    ["ai", "AI Advisor", Bot],
    ["climate", "Climate", Activity],
  ];

  return (
    <>
      {/* Mobile backdrop */}

      <button
        className={`backdrop ${
          open ? "show" : ""
        }`}
        onClick={() => setOpen(false)}
      />


      <aside
        className={`sidebar ${
          open ? "open" : ""
        }`}
      >

        {/* BRAND */}

        <div className="brand">

          <div className="brand-mark">
            <CloudRain size={21} />
          </div>

          <div>
            <strong>WeatherGPT</strong>
            <span>Disaster Intelligence</span>
          </div>

        </div>


        {/* SECTION TITLE */}

        <div className="side-title">
          MONITORING
        </div>


        {/* NAVIGATION */}

        <nav>

          {items.map(
            ([id, label, Icon]) => (
              <button
                key={id}
                className={`nav ${
                  active === id
                    ? "active"
                    : ""
                }`}
                onClick={() => {
                  setActive(id);
                  setOpen(false);
                }}
              >

                <Icon size={18} />

                <span>{label}</span>

                {id === "alerts" && (
                  <b>2</b>
                )}

              </button>
            )
          )}

        </nav>


        <div className="side-spacer" />


        {/* SETTINGS */}

        <button
          className={`nav ${
            active === "settings"
              ? "active"
              : ""
          }`}
          onClick={() => {
            setActive("settings");
            setOpen(false);
          }}
        >

          <SettingsIcon size={18} />

          <span>Settings</span>

        </button>


        {/* SYSTEM STATUS */}

        <div className="system">

          <span>
            <i />
            Systems online
          </span>

          <small>
            Live data connection ready
          </small>

        </div>

      </aside>
    </>
  );
}


// ============================================================
// SEARCH BAR
// ============================================================

function SearchBar({ onChange }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);


  async function submit(event) {
    event.preventDefault();

    if (!query.trim()) {
      return;
    }

    setLoading(true);

    try {
      const locationsFound =
        await searchLocation(query);

      setResults(locationsFound);

    } catch {
      setResults([]);

    } finally {
      setLoading(false);
    }
  }


  function clearSearch() {
    setQuery("");
    setResults([]);
  }


  function selectLocation(location) {
    onChange(location);

    setQuery("");
    setResults([]);
  }


  return (
    <div className="search-wrap">

      {/* SEARCH FORM */}

      <form
        className="search"
        onSubmit={submit}
      >

        <Search size={17} />

        <input
          value={query}
          onChange={(event) =>
            setQuery(event.target.value)
          }
          placeholder="Search city, district or location..."
        />


        {query && (
          <button
            type="button"
            className="clear"
            onClick={clearSearch}
          >
            <X size={14} />
          </button>
        )}


        <button className="search-go">
          {loading ? "..." : "Search"}
        </button>

      </form>


      {/* SEARCH RESULTS */}

      {results.length > 0 && (
        <div className="results">

          {results.map(
            (location, index) => (
              <button
                key={index}
                onClick={() =>
                  selectLocation(location)
                }
              >

                <MapPin size={15} />

                <span>

                  <strong>
                    {location.name}
                  </strong>

                  <small>
                    {location.displayName}
                  </small>

                </span>

              </button>
            )
          )}

        </div>
      )}

    </div>
  );
}


// ============================================================
// TOP BAR
// ============================================================

function Topbar({
  onChange,
  onMenu,
  active,
  location,
  onToggleHistory
}) {
  const [showLocMenu, setShowLocMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const locRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (locRef.current && !locRef.current.contains(event.target)) {
        setShowLocMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getLocCode = (name) => {
    if (!name) return "";
    // If it's a known location, return code, else first 3 letters
    const codes = {
      "Dehradun": "DDN",
      "Delhi": "DEL",
      "Mussoorie": "MUS",
      "Rishikesh": "RSH"
    };
    return codes[name] || name.substring(0, 3).toUpperCase();
  };

  return (
    <header className="topbar">

      {/* MOBILE MENU */}

      <button
        className="mobile-menu"
        onClick={onMenu}
      >
        <Menu size={19} />
      </button>


      {/* DYNAMIC MIDDLE CONTENT */}
      {active === "ai" ? (
        <div className="topbar-title">
          <h2 style={{ fontSize: '18px', margin: 0, fontWeight: 600 }}>AI Advisor</h2>
        </div>
      ) : (
        <SearchBar
          onChange={onChange}
        />
      )}


      {/* RIGHT SIDE */}

      <div className="top-right">
        {active === "ai" && (
          <button onClick={onToggleHistory} style={{ background: 'rgba(0,0,0,0.05)', border: 'none', color: 'var(--ink)', cursor: 'pointer', width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MessageSquare size={19} />
          </button>
        )}

        <div style={{ position: 'relative' }} ref={locRef}>
          <button 
            className="location-code-box" 
            onClick={() => setShowLocMenu(!showLocMenu)}
            title={location?.name}
            style={{ background: 'rgba(0,0,0,0.05)', border: 'none', color: 'var(--ink)', cursor: 'pointer', padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' }}
          >
            {getLocCode(location?.name)}
          </button>
          
          {showLocMenu && (
            <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', background: 'var(--surface)', border: '1px solid var(--line)', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', width: '200px', zIndex: 1000 }}>
              <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: 'var(--ink)' }}>
                <strong>Current:</strong> {location?.name}
              </p>
              <button 
                onClick={() => {
                  onChange.gps();
                  setShowLocMenu(false);
                }}
                style={{ width: '100%', padding: '8px', border: 'none', background: 'var(--primary)', color: 'white', borderRadius: '6px', fontSize: '11px', cursor: 'pointer' }}
              >
                <LocateFixed size={14} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
                Use my location
              </button>
            </div>
          )}
        </div>

        <span className="gps-status">
          <i />
          GPS active
        </span>

        <div style={{ position: 'relative' }} ref={notifRef}>
          <button className="bell" onClick={() => setShowNotifications(!showNotifications)}>
            <Bell size={19} />
            <i />
          </button>
          
          {showNotifications && (
            <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', background: 'var(--surface)', border: '1px solid var(--line)', padding: '0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', width: '260px', zIndex: 1000, overflow: 'hidden' }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--line)', background: 'rgba(255,255,255,0.02)' }}>
                <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 600 }}>Updates for {location?.name}</h3>
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                <li style={{ padding: '12px 14px', borderBottom: '1px solid var(--line)', fontSize: '11px', color: 'var(--muted)', display: 'flex', gap: '8px' }}>
                  <span style={{ fontSize: '14px' }}>⚠️</span>
                  <span><strong>Heavy Rainfall Alert:</strong> Expected 45mm rain over the next 6 hours in {location?.name}.</span>
                </li>
                <li style={{ padding: '12px 14px', borderBottom: '1px solid var(--line)', fontSize: '11px', color: 'var(--muted)', display: 'flex', gap: '8px' }}>
                  <span style={{ fontSize: '14px' }}>📉</span>
                  <span><strong>Temperature Drop:</strong> Nightly lows dropping to 12°C. Protect sensitive crops.</span>
                </li>
                <li style={{ padding: '12px 14px', fontSize: '11px', color: 'var(--muted)', display: 'flex', gap: '8px' }}>
                  <span style={{ fontSize: '14px' }}>🌬️</span>
                  <span><strong>Wind Advisory:</strong> High winds up to 25km/h expected tomorrow morning.</span>
                </li>
              </ul>
            </div>
          )}
        </div>

      </div>

    </header>
  );
}


// ============================================================
// WEATHER CARD
// ============================================================

function WeatherCard({ weather }) {
  return (
    <section className="card weather">

      <div className="card-head">

        <div>

          <small>
            CURRENT CONDITIONS
          </small>

          <h2>Weather</h2>

        </div>

        <CloudRain size={20} />

      </div>


      {/* TEMPERATURE */}

      <div className="temp">

        <strong>
          {weather.temperature}°
        </strong>

        <span>C</span>

      </div>


      <p>Rain expected</p>


      {/* WEATHER DETAILS */}

      <div className="weather-list">

        <div>
          <Droplets />

          <span>
            Rain probability
          </span>

          <b>
            {weather.rainfall}%
          </b>
        </div>


        <div>
          <Wind />

          <span>
            Wind
          </span>

          <b>
            {weather.wind} km/h
          </b>
        </div>


        <div>
          <Droplets />

          <span>
            Humidity
          </span>

          <b>
            {weather.humidity}%
          </b>
        </div>


        <div>
          <Gauge />

          <span>
            Pressure
          </span>

          <b>
            {weather.pressure} hPa
          </b>
        </div>

      </div>

    </section>
  );
}


// ============================================================
// RISK CARDS
// ============================================================

function RiskCards({ risks }) {
  return (
    <section>

      <div className="section-head">

        <div>

          <small>
            RISK ASSESSMENT
          </small>

          <h2>
            Environmental hazards
          </h2>

        </div>


        <button>
          Detailed analysis
          <ChevronRight size={14} />
        </button>

      </div>


      <div className="risk-grid">

        {risks.map((risk) => {

          const Icon = risk.icon;

          return (
            <article
              className="risk-card"
              key={risk.name}
            >

              {/* ICON */}

              <div
                className={`risk-icon ${risk.level.toLowerCase()}`}
              >
                <Icon size={18} />
              </div>


              {/* NAME + LEVEL */}

              <div className="risk-name">

                <span>
                  {risk.name}
                </span>

                <b
                  className={risk.level.toLowerCase()}
                >
                  {risk.level}
                </b>

              </div>


              {/* SCORE */}

              <div className="score">

                <strong>
                  {risk.score}
                </strong>

                <span>
                  /100
                </span>

              </div>


              {/* PROGRESS BAR */}

              <div className="bar">

                <i
                  style={{
                    width: `${risk.score}%`,
                  }}
                />

              </div>


              <small>
                {risk.detail}
              </small>

            </article>
          );
        })}

      </div>

    </section>
  );
}


// ============================================================
// ALERT PREVIEW
// ============================================================

function AlertsPreview({
  alerts,
  setActive,
}) {
  return (
    <section className="card">

      <div className="section-head compact">

        <div>

          <small>
            ACTIVE ALERTS
          </small>

          <h2>
            What needs attention
          </h2>

        </div>


        <button
          onClick={() =>
            setActive("alerts")
          }
        >
          View all
          <ChevronRight size={14} />
        </button>

      </div>


      {alerts.map((alert) => (
        <div
          className="alert-row"
          key={alert.title}
        >

          <i
            className={`severity ${alert.level.toLowerCase()}`}
          />


          <div>

            <strong>
              {alert.title}
            </strong>

            <span>
              {alert.time}
            </span>

            <p>
              {alert.detail}
            </p>

          </div>


          <ChevronRight size={16} />

        </div>
      ))}

    </section>
  );
}


// ============================================================
// AI ADVISOR PREVIEW
// ============================================================

function AdvisorPreview({
  location,
  setActive,
}) {
  return (
    <section className="card advisor">

      <div className="advisor-title">

        <div className="ai-icon">
          <Bot size={18} />
        </div>

        <div>

          <small>
            AI ADVISOR
          </small>

          <h2>
            Ask about this location
          </h2>

        </div>

      </div>


      <p>
        Ask whether travel is safe, what
        hazards are developing, or how
        weather may affect farming.
      </p>


      <button
        onClick={() => setActive("ai")}
      >

        <MessageSquare size={16} />

        <span>
          Will it be safe to travel to{" "}
          {location.name} tomorrow?
        </span>

        <ChevronRight size={16} />

      </button>

    </section>
  );
}


// ============================================================
// OVERVIEW PAGE
// ============================================================

function Overview({
  location,
  data,
  setActive,
}) {
  return (
    <div className="page">

      {/* INTRO */}

      <div className="intro">

        <div>

          <small>
            SITUATIONAL AWARENESS
          </small>

          <h1>
            Disaster & weather intelligence
          </h1>

          <p>
            Understand how current and
            forecast conditions may affect
            people, infrastructure and
            agriculture.
          </p>

        </div>


        <div className="location-pill">

          <MapPin size={15} />

          <b>
            {location.name}
          </b>

          , {location.region}

        </div>

      </div>


      {/* MAP + WEATHER */}

      <div className="overview-grid">

        <section className="card map-card">

          <div className="card-head">

            <div>

              <small>
                LIVE GIS
              </small>

              <h2>
                Risk map
              </h2>

            </div>


            <span className="live">

              <i />

              Live

            </span>

          </div>


          <RiskMap
            location={location}
            risks={data.risks}
          />

        </section>


        <WeatherCard
          weather={data.weather}
        />

      </div>


      {/* RISK ASSESSMENT */}

      <RiskCards
        risks={data.risks}
      />


      {/* ALERTS + AI */}

      <div className="bottom-grid">

        <AlertsPreview
          alerts={data.alerts}
          setActive={setActive}
        />

        <AdvisorPreview
          location={location}
          setActive={setActive}
        />

      </div>


      {/* DECISION SIGNAL */}

      <div className="decision">

        <ShieldAlert size={20} />

        <div>

          <small>
            CURRENT DECISION SIGNAL
          </small>

          <strong>
            Conditions require caution for
            exposed slopes and low-lying areas.
          </strong>

        </div>


        <button
          onClick={() =>
            setActive("risk")
          }
        >
          Open risk analysis
          <ChevronRight size={15} />
        </button>

      </div>

    </div>
  );
}


// ============================================================
// RISK MAP PAGE
// ============================================================

function RiskPage({
  location,
  risks,
}) {
  const [layer, setLayer] = useState(
    "Risk"
  );

  const layers = [
    "Risk",
    "Rainfall",
    "Terrain",
    "Exposure",
  ];

  return (
    <div className="page">

      <div className="intro">

        <div>

          <small>
            GIS DECISION SUPPORT
          </small>

          <h1>
            Risk map
          </h1>

          <p>
            Combine location, terrain and
            forecast signals to understand
            where hazards may intensify.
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
            className={
              layer === item
                ? "active"
                : ""
            }
            onClick={() =>
              setLayer(item)
            }
          >
            {item}
          </button>

        ))}

      </div>


      {/* LARGE MAP */}

      <section className="card large-map">

        <div className="card-head">

          <div>

            <small>
              ACTIVE LAYER
            </small>

            <h2>
              {layer} intelligence
            </h2>

          </div>


          <span className="chip">

            <Globe2 size={13} />

            GIS

          </span>

        </div>


        <RiskMap
          location={location}
          risks={risks}
          large
        />

      </section>


      {/* RISK ANALYSIS */}

      <div className="analysis-grid">

        {risks.map((risk) => {

          const Icon = risk.icon;

          return (
            <div
              className="card analysis"
              key={risk.name}
            >

              <div
                className={`risk-icon ${risk.level.toLowerCase()}`}
              >
                <Icon size={18} />
              </div>


              <div>

                <small>
                  {risk.name.toUpperCase()}
                </small>

                <h3>
                  {risk.score}/100
                </h3>

                <p>
                  {risk.detail}. Your
                  backend can calculate this
                  using rainfall intensity,
                  slope, soil moisture,
                  land cover, drainage and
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


// ============================================================
// ALERTS PAGE
// ============================================================

function AlertsPage({
  location,
  alerts,
}) {
  const list = [
    ...alerts,

    {
      level: "Watch",
      title: "Road visibility may reduce",
      detail:
        "Rain and low cloud may affect hill roads and travel visibility.",
      time: "Next 6 hours",
    },

    {
      level: "Information",
      title: "Forecast model update",
      detail:
        "The next forecast cycle can change the hazard outlook as new observations arrive.",
      time: "Model cycle",
    },
  ];

  return (
    <div className="page">

      {/* HEADER */}

      <div className="intro">

        <div>

          <small>
            EARLY WARNING
          </small>

          <h1>
            Alerts & warnings
          </h1>

          <p>
            Prioritised warnings for{" "}
            {location.name}, organised by
            urgency and expected impact.
          </p>

        </div>


        <div className="alert-summary">

          <b>2</b>

          <span>
            priority alerts
          </span>

        </div>

      </div>


      <div className="alert-layout">

        {/* ALERT LIST */}

        <section className="card">

          <div className="card-head">

            <div>

              <small>
                LIVE FEED
              </small>

              <h2>
                Active warnings
              </h2>

            </div>

            <Bell size={20} />

          </div>


          {list.map((alert, index) => (

            <article
              className={`full-alert ${alert.level.toLowerCase()}`}
              key={alert.title}
            >

              <div className="full-icon">

                {index === 0 ? (
                  <CloudRain size={19} />
                ) : index === 1 ? (
                  <Mountain size={19} />
                ) : (
                  <AlertTriangle size={19} />
                )}

              </div>


              <div>

                <div className="alert-meta">

                  <b>
                    {alert.level}
                  </b>

                  <span>
                    {alert.time}
                  </span>

                </div>


                <h3>
                  {alert.title}
                </h3>

                <p>
                  {alert.detail}
                </p>

              </div>


              <ChevronRight size={17} />

            </article>

          ))}

        </section>


        {/* RESPONSE GUIDE */}

        <aside className="card guide">

          <small>
            RESPONSE GUIDE
          </small>

          <h2>
            What should you do?
          </h2>


          {[
            "Check the latest warning before travelling.",
            "Avoid steep slopes and water crossings during intense rainfall.",
            "Follow official local evacuation or road-closure instructions.",
          ].map((text, index) => (

            <div
              className="guide-row"
              key={text}
            >

              <b>
                0{index + 1}
              </b>

              <span>
                {text}
              </span>

            </div>

          ))}


          <button className="primary">

            Acknowledge alerts

            <Check size={15} />

          </button>

        </aside>

      </div>

    </div>
  );
}


// ============================================================
// AGRICULTURE PAGE
// ============================================================

function Agriculture({
  location,
}) {
  const crops = [
    [
      "Rice",
      "Good",
      "Suitable if rainfall remains consistent and field drainage is maintained.",
    ],

    [
      "Maize",
      "Caution",
      "Avoid unnecessary field operations during the heavy rainfall window.",
    ],

    [
      "Vegetables",
      "Caution",
      "Protect seedlings from waterlogging and monitor fungal disease risk.",
    ],
  ];


  const fieldConditions = [
    [CloudRain, "Rainfall", "18 mm"],
    [Droplets, "Humidity", "82%"],
    [Thermometer, "Temperature", "28°C"],
    [Wind, "Wind", "14 km/h"],
  ];


  return (
    <div className="page">

      {/* INTRO */}

      <div className="intro">

        <div>

          <small>
            FARM DECISION SUPPORT
          </small>

          <h1>
            Agriculture advisory
          </h1>

          <p>
            Translate weather and
            environmental conditions into
            practical crop and field
            decisions.
          </p>

        </div>


        <div className="location-pill">

          <Leaf size={15} />

          {location.name}

        </div>

      </div>


      {/* FARM SUMMARY */}

      <div className="farm-grid">

        <div className="card farm-highlight">

          <div className="farm-icon">
            <Sprout size={23} />
          </div>

          <small>
            RECOMMENDED FOCUS
          </small>

          <h2>
            Rice
          </h2>

          <b>
            Good suitability
          </b>

          <p>
            Current rainfall and
            temperature are compatible with
            rice, subject to local soil and
            water conditions.
          </p>

        </div>


        <div className="card conditions">

          <small>
            FIELD CONDITIONS
          </small>

          <h2>
            Current signals
          </h2>


          {fieldConditions.map(
            ([Icon, label, value]) => (

              <div key={label}>

                <Icon size={16} />

                <span>
                  {label}
                </span>

                <b>
                  {value}
                </b>

              </div>

            )
          )}

        </div>

      </div>


      {/* CROP OUTLOOK */}

      <div className="section-head standalone">

        <div>

          <small>
            CROP OUTLOOK
          </small>

          <h2>
            Seasonal recommendations
          </h2>

        </div>

      </div>


      <div className="crop-grid">

        {crops.map(
          ([name, status, description]) => (

            <article
              className="card crop"
              key={name}
            >

              <div className="crop-top">

                <div className="crop-icon">
                  <Sprout size={17} />
                </div>

                <span
                  className={status.toLowerCase()}
                >
                  {status}
                </span>

              </div>


              <h3>
                {name}
              </h3>


              <p>
                {description}
              </p>


              <div>

                View advisory

                <ChevronRight size={14} />

              </div>

            </article>

          )
        )}

      </div>


      {/* NOTE */}

      <div className="note">

        <AlertTriangle size={17} />

        <span>
          These are frontend placeholders.
          Connect your team's soil, crop,
          rainfall and forecast models to
          make the advisory
          location-specific.
        </span>

      </div>

    </div>
  );
}


// ============================================================
// CLIMATE PAGE
// ============================================================

function Climate({
  location,
}) {
  const months = [
    ["Jan", 32],
    ["Feb", 38],
    ["Mar", 44],
    ["Apr", 51],
    ["May", 62],
    ["Jun", 84],
    ["Jul", 92],
    ["Aug", 88],
    ["Sep", 69],
    ["Oct", 42],
    ["Nov", 27],
    ["Dec", 24],
  ];


  const metrics = [
    [
      "Average rainfall",
      "1,920",
      "mm/yr",
      "+8% vs baseline",
    ],

    [
      "Rainfall extremes",
      "14",
      "days",
      "above 50 mm/day",
    ],

    [
      "Moisture trend",
      "+4.2",
      "%",
      "seasonal increase",
    ],
  ];


  return (
    <div className="page">

      {/* INTRO */}

      <div className="intro">

        <div>

          <small>
            HISTORICAL INTELLIGENCE
          </small>

          <h1>
            Climate analysis
          </h1>

          <p>
            Use historical patterns to put
            current hazards and future
            forecasts into context.
          </p>

        </div>


        <div className="location-pill">

          <CalendarDays size={15} />

          {location.name}

        </div>

      </div>


      {/* METRICS */}

      <div className="metric-grid">

        {metrics.map(
          ([label, value, unit, description]) => (

            <div
              className="card metric"
              key={label}
            >

              <span>
                {label}
              </span>

              <strong>

                {value}

                <small>
                  {unit}
                </small>

              </strong>

              <b>
                {description}
              </b>

            </div>

          )
        )}

      </div>


      {/* CLIMATE CHART */}

      <section className="card climate-chart">

        <div className="card-head">

          <div>

            <small>
              RAINFALL PATTERN
            </small>

            <h2>
              Historical monthly rainfall
            </h2>

          </div>

          <Activity size={19} />

        </div>


        <div className="chart">

          {months.map(([month, value]) => (

            <div key={month}>

              <i
                style={{
                  height: `${value}%`,
                }}
              />

              <span>
                {month}
              </span>

            </div>

          ))}

        </div>

      </section>


      {/* INSIGHTS */}

      <div className="insight-grid">

        <div className="card insight">

          <small>
            TREND
          </small>

          <h3>
            Monsoon concentration
          </h3>

          <p>
            Most annual rainfall is
            concentrated between June and
            September, making rainfall
            intensity a key input for flood
            and slope-risk models.
          </p>

        </div>


        <div className="card insight">

          <small>
            MODEL INPUT
          </small>

          <h3>
            Historical context
          </h3>

          <p>
            Backend climate analysis can
            compare the current forecast
            against historical percentiles to
            flag unusual conditions.
          </p>

        </div>

      </div>

    </div>
  );
}


// ============================================================
// AI ADVISOR PAGE
// ============================================================

function AIAdvisor({
  location,
  isHistoryOpen,
  setIsHistoryOpen
}) {
  const [messages, setMessages] =
    useState([
      {
        role: "assistant",
        text: `I can help interpret weather and hazard conditions for ${location.name}. Ask me about travel, rainfall, landslides, floods or farming.`,
      },
    ]);


  const [input, setInput] = useState("");


  function send(event) {
    event.preventDefault();

    if (!input.trim()) {
      return;
    }

    const text = input.trim();

    setMessages((currentMessages) => [
      ...currentMessages,

      {
        role: "user",
        text,
      },

      {
        role: "assistant",
        text:
          "This is the frontend conversation layer. Connect your team's LLM endpoint here so responses can use live weather, GIS risk scores, forecasts and alerts.",
      },
    ]);

    setInput("");
  }


  const prompts = [
    "Is it safe to travel tomorrow?",
    "Why is landslide risk high?",
    "Should farmers irrigate today?",
  ];


  const contextItems = [
    [ShieldAlert, "GIS risk layers"],
    [Bot, "Forecast model output"],
    [Bell, "Alerts & advisories"],
  ];


  return (
    <div className="page">

      {/* INTRO - Hidden on Mobile */}

      <div className="intro intro-desktop-only">

        <div>

          <small>
            DECISION SUPPORT
          </small>

          <h1>
            AI Advisor
          </h1>

          <p>
            Ask natural-language questions
            and turn meteorological and GIS
            data into decisions.
          </p>

        </div>


        <div className="ai-location">

          <Bot size={15} />

          {location.name}

        </div>

      </div>


      <div className="ai-layout">

        {/* PREVIOUS CHATS SIDEBAR */}
        <div className={`chat-history-overlay ${isHistoryOpen ? 'show' : ''}`} onClick={() => setIsHistoryOpen(false)}></div>
        <aside className={`card chat-history ${isHistoryOpen ? 'open' : ''}`}>
          <div className="history-head">
            <h3>Previous Chats</h3>
          </div>
          <div className="history-list">
            {[
              "Rainfall near Dehradun",
              "Flood risks next week",
              "Farming advice for wheat",
              "Is the road to Mussoorie open?"
            ].map((chat, i) => (
              <button key={i} className="history-item">
                <MessageSquare size={15} />
                <span>{chat}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* CHAT */}

        <section className="card chat">

          <div className="chat-head">

            <div className="ai-icon big">

              <Bot size={21} />

            </div>


            <div>

              <b>
                WeatherGPT Advisor
              </b>

              <span>
                Context: {location.name}
              </span>

            </div>


            <em>
              Online
            </em>

          </div>


          {/* MESSAGES */}

          <div className="messages">

            {messages.map(
              (message, index) => (

                <div
                  className={`message ${message.role}`}
                  key={index}
                >

                  <div className="msg-avatar">

                    {message.role ===
                    "assistant" ? (
                      <Bot size={14} />
                    ) : (
                      "You"
                    )}

                  </div>


                  <p>
                    {message.text}
                  </p>

                </div>

              )
            )}

          </div>


          {/* QUICK PROMPTS */}

          <div className="prompts">

            {prompts.map((prompt) => (

              <button
                key={prompt}
                onClick={() =>
                  setInput(prompt)
                }
              >
                {prompt}
              </button>

            ))}

          </div>


          {/* CHAT INPUT */}

          <form
            className="chat-input"
            onSubmit={send}
          >

            <input
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              placeholder="Ask about weather, hazards or farming..."
            />


            <button type="button">

              <Mic size={17} />

            </button>


            <button
              className="send"
              type="submit"
            >

              <Send size={16} />

            </button>

          </form>

        </section>

      </div>

    </div>
  );
}


// ============================================================
// SETTINGS PAGE
// ============================================================

function Settings() {
  const [alerts, setAlerts] =
    useState(true);

  const [language, setLanguage] =
    useState("English");


  return (
    <div className="page">

      {/* INTRO */}

      <div className="intro">

        <div>

          <small>
            PREFERENCES
          </small>

          <h1>
            Settings
          </h1>

          <p>
            Configure alerts,
            accessibility and location
            behaviour.
          </p>

        </div>

      </div>


      <div className="settings">

        {/* NOTIFICATIONS */}

        <section className="card settings-card">

          <small>
            NOTIFICATIONS
          </small>

          <h2>
            Alert preferences
          </h2>


          <div className="setting">

            <div className="set-icon">
              <Bell size={17} />
            </div>


            <div>

              <b>
                Hazard alerts
              </b>

              <span>
                Receive high-priority risk
                notifications.
              </span>

            </div>


            <button
              className={`toggle ${
                alerts ? "on" : ""
              }`}
              onClick={() =>
                setAlerts(!alerts)
              }
            >
              <i />
            </button>

          </div>


          <div className="setting">

            <div className="set-icon">
              <Smartphone size={17} />
            </div>


            <div>

              <b>
                Mobile alerts
              </b>

              <span>
                Optimise warning messages
                for small screens.
              </span>

            </div>


            <em>
              Automatic
            </em>

          </div>

        </section>


        {/* ACCESSIBILITY */}

        <section className="card settings-card">

          <small>
            ACCESSIBILITY
          </small>

          <h2>
            Language & access
          </h2>


          <div className="setting">

            <div className="set-icon">
              <Languages size={17} />
            </div>


            <div>

              <b>
                Language
              </b>

              <span>
                Choose the language for
                advisories.
              </span>

            </div>


            <select
              value={language}
              onChange={(event) =>
                setLanguage(
                  event.target.value
                )
              }
            >

              <option>
                English
              </option>

              <option>
                Hindi
              </option>

              <option>
                Garhwali
              </option>

            </select>

          </div>


          <div className="setting">

            <div className="set-icon">
              <Globe2 size={17} />
            </div>


            <div>

              <b>
                Map provider
              </b>

              <span>
                OpenStreetMap base layer.
              </span>

            </div>


            <em>
              OpenStreetMap
            </em>

          </div>

        </section>


        {/* DATA & PRIVACY */}

        <section className="card settings-card wide">

          <small>
            DATA & PRIVACY
          </small>

          <h2>
            Location behaviour
          </h2>


          <div className="setting">

            <div className="set-icon">
              <MapPin size={17} />
            </div>


            <div>

              <b>
                Location access
              </b>

              <span>
                Your browser location centres
                the map and requests
                location-specific data.
              </span>

            </div>


            <em>
              Browser controlled
            </em>

          </div>


          <div className="setting">

            <div className="set-icon">
              <Shield size={17} />
            </div>


            <div>

              <b>
                Model transparency
              </b>

              <span>
                Risk scores should expose
                contributing variables and
                model confidence when the
                backend is connected.
              </span>

            </div>

          </div>

        </section>

      </div>

    </div>
  );
}


// ============================================================
// LOGIN COMPONENT
// ============================================================

function Login({ onLogin }) {
  const [listening, setListening] = useState(false);

  function handleLogin() {
    if (listening) return;
    setListening(true);
    // Simulate speech detection delay
    setTimeout(() => {
      onLogin();
    }, 2500);
  }

  return (
    <div className="login-screen">
      <div className="login-content">
        <h2 className="login-text-en">Please speak in your language</h2>
        
        <button 
          className={`mic-button ${listening ? "listening" : ""}`} 
          onClick={handleLogin}
          aria-label="Speak to login"
        >
          <Mic size={52} className="mic-icon" />
          <div className="pulse-ring"></div>
        </button>
        
        <h2 className="login-text-hi">कृपया अपनी भाषा में बोलें</h2>
        
        {listening && <p className="status-text">Listening & detecting language...</p>}
      </div>
    </div>
  );
}


// ============================================================
// MAIN APP
// ============================================================

export default function App() {

  // ----------------------------------------------------------
  // AUTHENTICATION
  // ----------------------------------------------------------

  const [isAuthenticated, setIsAuthenticated] = useState(false);


  // ----------------------------------------------------------
  // ACTIVE PAGE
  // ----------------------------------------------------------

  const [active, setActive] =
    useState("ai"); // Default to AI Advisor after login


  // ----------------------------------------------------------
  // MOBILE SIDEBAR
  // ----------------------------------------------------------

  const [mobile, setMobile] =
    useState(false);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);


  // ----------------------------------------------------------
  // CURRENT LOCATION
  // ----------------------------------------------------------

  const [location, setLocation] =
    useState(locations.Dehradun);


  // ----------------------------------------------------------
  // WEATHER / RISK DATA
  // ----------------------------------------------------------

  const [data, setData] =
    useState(demo);


  // ----------------------------------------------------------
  // GPS LOADING
  // ----------------------------------------------------------

  const [gpsLoading, setGpsLoading] =
    useState(false);


  // ==========================================================
  // LOCATION CHANGE
  // ==========================================================

  const change = useMemo(() => {

    const updateLocation = (nextLocation) => {

      setLocation(nextLocation);

      setData((currentData) => ({
        ...currentData,

        weather: {
          ...currentData.weather,

          temperature:
            nextLocation.name === "Mussoorie"
              ? 20
              : nextLocation.name === "Rishikesh"
              ? 31
              : 28,
        },
      }));

    };


    // --------------------------------------------------------
    // GPS
    // --------------------------------------------------------

    updateLocation.gps = async () => {

      setGpsLoading(true);

      try {

        const coordinates =
          await getGPSLocation();

        const cityName = await reverseGeocode(coordinates.latitude, coordinates.longitude);

        updateLocation({
          name: cityName,
          region: "India",
          lat: coordinates.latitude,
          lon: coordinates.longitude,
        });

      } catch {

        alert(
          "Location access was unavailable. Please allow browser location permission and try again."
        );

      } finally {

        setGpsLoading(false);

      }

    };


    return updateLocation;

  }, []);


  // ==========================================================
  // SIMULATED LIVE DATA UPDATE
  // ==========================================================

  useEffect(() => {

    const timer = setInterval(() => {

      setData((currentData) => ({
        ...currentData,

        weather: {
          ...currentData.weather,

          wind:
            currentData.weather.wind === 14
              ? 15
              : 14,
        },
      }));

    }, 30000);


    return () => {
      clearInterval(timer);
    };

  }, []);


  // ==========================================================
  // PAGE ROUTING
  // ==========================================================

  let page;


  if (active === "overview") {

    page = (
      <Overview
        location={location}
        data={data}
        setActive={setActive}
      />
    );

  } else if (active === "risk") {

    page = (
      <RiskPage
        location={location}
        risks={data.risks}
      />
    );

  } else if (active === "alerts") {

    page = (
      <AlertsPage
        location={location}
        alerts={data.alerts}
      />
    );

  } else if (active === "agriculture") {

    page = (
      <Agriculture
        location={location}
      />
    );

  } else if (active === "climate") {

    page = (
      <Climate
        location={location}
      />
    );

  } else if (active === "ai") {

    page = (
      <AIAdvisor
        location={location}
        isHistoryOpen={isHistoryOpen}
        setIsHistoryOpen={setIsHistoryOpen}
      />
    );

  } else {

    page = <Settings />;

  }


  // ==========================================================
  // APP LAYOUT
  // ==========================================================

  if (!isAuthenticated) {
    return (
      <Login 
        onLogin={() => {
          setIsAuthenticated(true);
          setActive("ai");
        }} 
      />
    );
  }

  return (
    <div className="app">

      {/* SIDEBAR */}

      <Sidebar
        active={active}
        setActive={setActive}
        open={mobile}
        setOpen={setMobile}
      />


      {/* MAIN CONTENT */}

      <main>

        <Topbar
          onChange={change}
          onMenu={() =>
            setMobile(true)
          }
          active={active}
          location={location}
          onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
        />


        {/* GPS LOADING */}

        {gpsLoading && (
          <div className="gps-loading">

            <LocateFixed size={15} />

            Getting your location...

          </div>
        )}


        {/* CURRENT PAGE */}

        {page}

      </main>

    </div>
  );
}