# WeatherGPT — Architecture & Implementation Specification

> **Document purpose:** Technically defensible architecture for a weather decision-intelligence and disaster-management platform, optimized for a hackathon prototype that is realistically buildable yet technically impressive.

---

## 1. Concept Critique & Weak Points

Before finalizing the architecture, here are the honest weaknesses I see in the current concept:

| # | Weakness | Severity | Recommendation |
|---|----------|----------|----------------|
| 1 | **Feature bloat for a hackathon.** 10+ major features (IVR, radio, offline, multilingual voice, GIS, agentic AI, multimodal) is 3× what a team can prototype. | 🔴 Critical | Ruthlessly scope to 3 X-factors. Defer IVR/radio/offline to slides. |
| 2 | **"Low/no connectivity" is architecturally expensive.** True offline requires service workers, local DB (IndexedDB), sync queues, conflict resolution, and offline map tiles. This alone is a multi-sprint effort. | 🔴 Critical | Defer. Show it on the roadmap slide, not in the prototype. |
| 3 | **IVR/voice call and SMS dissemination require paid services (Twilio).** Twilio's free trial limits you to verified numbers only, 75 voice minutes, and 100 SMS — you can't demo broadcasting. | 🟡 High | Prototype the *backend logic* (queue + template), but demo it with a mock/simulation UI, not live calls. |
| 4 | **Radio integration has no practical API.** There is no programmable API for FM/AM broadcast. This is purely an institutional partnership, not a technical feature. | 🟡 High | Remove from technical scope entirely. Mention as a "future institutional integration" in the pitch. |
| 5 | **Probability/confidence risk scoring needs domain expertise.** Without a meteorologist defining thresholds (e.g., "200mm/6hr = P(flood) > 0.8"), the numbers are arbitrary. | 🟡 High | Use published NDMA/IMD threshold tables as ground truth. Make the engine configurable, not scientifically novel. |
| 6 | **Multilingual voice-first onboarding is impressive but fragile.** ASR + language detection in Indian languages (Hindi, Tamil, Bengali, etc.) has variable accuracy, and a failed first interaction kills user trust. | 🟡 Medium | Always provide a visible language selector as fallback. Voice is the *happy path*, not the only path. |
| 7 | **"Conversational UI that controls the app" has high LLM latency.** If every navigation action goes through Gemini, the UI feels sluggish vs. a simple button tap. | 🟡 Medium | Hybrid: Direct navigation buttons *always exist*. The agent is an *accelerator*, not a gatekeeper. |
| 8 | **PostGIS for a hackathon is heavy infrastructure.** Setup, data loading, and spatial query tuning takes significant time. | 🟡 Medium | Use a lightweight GeoJSON-based approach for the prototype. PostGIS is the *production* choice. |

---

## 2. Strongest X-Factors (Final 3)

After evaluation, these are the three differentiators that are (a) technically demonstrable, (b) genuinely novel, and (c) buildable in a hackathon:

### X-Factor 1: Agentic Weather Intelligence (Not a Chatbot)
> The LLM is an *orchestrator*, not a weather database. It calls authoritative tools (weather API, risk engine, GIS) and synthesizes actionable advisories with probability and confidence scores. It never invents data.

**Why this wins:** Every other hackathon team will build "chatbot + weather API." We show tool-calling traces, confidence scores, and the LLM *reasoning about* which tools to invoke. Judges can see the agent's thought process.

### X-Factor 2: Probability + Confidence Risk Engine with Spatial Visualization
> A deterministic risk engine that converts raw weather parameters into probability scores using published threshold tables, visualized on an interactive risk map with color-coded severity zones.

**Why this wins:** This is the "decision intelligence" differentiator. We're not showing temperature — we're showing "78% probability of flooding in your district, confidence: high, based on 3 converging data sources."

### X-Factor 3: Multilingual Voice-First Onboarding → Adaptive UI
> User speaks → language detected → app configures → all subsequent interactions in detected language. Demonstrates accessibility for non-literate users and disaster-management reach in linguistically diverse regions.

**Why this wins:** Viscerally impressive in a live demo. The microphone → auto-detect → personalized greeting flow takes 10 seconds and immediately shows accessibility + AI capability.

---

## 3. Complete System Architecture

### 3.1 High-Level Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        PWA["Next.js PWA<br/>(Mobile-First)"]
        SW["Service Worker<br/>(Caching + Push)"]
    end

    subgraph "API Gateway"
        GW["FastAPI Gateway<br/>/api/v1/*"]
    end

    subgraph "AI Orchestration Layer"
        AGENT["Gemini Agent<br/>(Tool Calling)"]
        TOOLS["Tool Registry"]
    end

    subgraph "Core Services"
        WEATHER["Weather Service"]
        RISK["Risk Engine"]
        GIS["GIS Service"]
        ALERT["Alert Service"]
        VOICE["Voice/Language Service"]
    end

    subgraph "Data Layer"
        PG["PostgreSQL + PostGIS"]
        REDIS["Redis<br/>(Cache + Pub/Sub)"]
        STORE["File Store<br/>(GeoJSON/Tiles)"]
    end

    subgraph "External APIs"
        OM["Open-Meteo API"]
        IMD["IMD API"]
        GEMINI["Gemini API"]
        FCM["Firebase Cloud Messaging"]
    end

    PWA --> GW
    SW --> FCM
    GW --> AGENT
    AGENT --> TOOLS
    TOOLS --> WEATHER
    TOOLS --> RISK
    TOOLS --> GIS
    TOOLS --> ALERT
    TOOLS --> VOICE
    WEATHER --> OM
    WEATHER --> IMD
    AGENT --> GEMINI
    WEATHER --> REDIS
    RISK --> PG
    GIS --> PG
    GIS --> STORE
    ALERT --> FCM
    ALERT --> REDIS
```

### 3.2 Technology Stack Decisions

| Layer | Choice | Why | Rejected Alternative | Why Rejected |
|-------|--------|-----|---------------------|-------------|
| **Frontend** | Next.js 15 + TypeScript | SSR for SEO, App Router for layouts, built-in API routes for BFF, excellent PWA support via `next-pwa` | React SPA (Vite) | No SSR, no built-in routing conventions, harder to add PWA offline later |
| **CSS** | Vanilla CSS + CSS custom properties | Maximum control, no build-time dependency, works perfectly in PWA offline cache | Tailwind CSS | Adds build complexity, utility classes are harder to maintain at scale, not requested |
| **Maps** | MapLibre GL JS | Fully open-source (BSD-3), WebGL-accelerated, no vendor lock-in, free tile hosting via OpenFreeMap/Protomaps | Mapbox GL JS | Proprietary license since v2, requires API key with usage limits, vendor lock-in |
| **Backend** | FastAPI (Python) | Async-native, automatic OpenAPI docs, Pydantic validation, Python ecosystem for data/GIS (GDAL, Shapely, NumPy) | Express.js / NestJS | Python is superior for GIS/data processing; FastAPI's auto-docs are a demo advantage |
| **Database** | PostgreSQL 16 + PostGIS 3.4 | Industry-standard spatial DB, ST_* functions for risk zone queries, native JSON support, free | MongoDB with geospatial | Weaker spatial query capabilities, no native raster support, less mature GIS ecosystem |
| **Cache** | Redis 7 | Sub-ms reads for weather cache, Pub/Sub for real-time alerts, sorted sets for leaderboards | Memcached | No Pub/Sub, no persistence, no data structures beyond key-value |
| **AI Model** | Gemini 3.7 Flash | 1M token context, fast, built-in function calling, multimodal (audio input for voice), cost-effective | GPT-4o / Claude | Gemini's native function calling is tighter, audio input is native (no separate ASR needed), free tier is generous |
| **Speech** | Gemini 3.5 Transcribe | Native multilingual STT including Indian languages, no separate ASR service needed | Whisper / Google Cloud STT | Extra service to manage, Whisper requires GPU hosting, Cloud STT has per-minute costs |
| **Weather API** | Open-Meteo (primary) | Free, no API key, 10K calls/day, global coverage, hourly resolution, ensemble forecasts | OpenWeatherMap | Free tier is only 1K calls/day, requires API key, less model variety |
| **Push** | Firebase Cloud Messaging (FCM) | Free, unlimited messages, works with Capacitor plugin, reliable delivery | OneSignal / Pusher | FCM is free at any scale; others have message limits or costs |
| **Containerization** | Docker Compose | Single `docker-compose up` for full stack, standard, works everywhere | Kubernetes | Overkill for a hackathon; Docker Compose is sufficient for demo |
| **PWA → Native** | Capacitor 6 | Wraps existing Next.js PWA, provides native APIs (push, geolocation, haptics), no code rewrite | React Native / Flutter | Requires complete UI rewrite; Capacitor reuses the PWA codebase |

---

## 4. Frontend Architecture

### 4.1 Screen Map & Navigation

```mermaid
graph LR
    subgraph "Onboarding (First Launch)"
        VOICE_OB["Voice Onboarding<br/>🎤 Speak your language"]
        LOC_OB["Location Permission<br/>📍 Allow location"]
        PROFILE["Profile Setup<br/>👤 User type selection"]
    end

    subgraph "Main App (Bottom Tab Navigation)"
        HOME["🏠 Home<br/>(Weather Dashboard)"]
        CHAT["💬 Chat<br/>(Conversational AI)"]
        MAP["🗺️ Risk Map<br/>(Spatial View)"]
        ALERTS["🔔 Alerts<br/>(Notification Center)"]
    end

    subgraph "Secondary Screens"
        DETAIL["Weather Detail"]
        ADVISORY["Advisory Detail"]
        SETTINGS["Settings"]
        HISTORY["Chat History"]
    end

    VOICE_OB --> LOC_OB --> PROFILE --> HOME
    HOME --> DETAIL
    HOME --> ADVISORY
    CHAT --> MAP
    CHAT --> ALERTS
    HOME --> SETTINGS
    CHAT --> HISTORY
```

### 4.2 Screen Specifications

#### Screen 1: Voice Onboarding (`/onboarding`)
- **Layout:** Full-screen, centered microphone animation (pulsing ring)
- **Behavior:** Tap mic → record 3–5 sec → send audio to Gemini → detect language → show greeting in detected language
- **Fallback:** Language grid selector (12 languages) below the mic, always visible
- **State:** `localStorage.onboardingComplete = true` after completion
- **Design:** Dark gradient background, glassmorphic mic button, ripple animation on recording

#### Screen 2: Home / Weather Dashboard (`/`)
- **Layout:** Scrollable single-column, mobile-first
- **Components:**
  - `<CurrentWeather />` — temperature, icon, feels-like, location name
  - `<RiskBanner />` — if active risk > threshold, show colored banner with probability (e.g., "⚠️ Flood risk: 78% | High confidence")
  - `<HourlyForecast />` — horizontal scroll, 24-hour cards
  - `<ActiveAdvisories />` — list of contextual advisories for user's profile type
  - `<QuickActions />` — "Ask WeatherGPT", "View Risk Map", "Check Alerts"
- **Data flow:** SSR initial load → client-side revalidation every 15 min via SWR

#### Screen 3: Chat / Conversational AI (`/chat`)
- **Layout:** Full-height chat interface with input bar at bottom
- **Components:**
  - `<MessageList />` — scrollable messages (user + agent)
  - `<AgentMessage />` — supports text, weather cards, risk cards, map embeds, advisory cards
  - `<ToolTrace />` — collapsible "thinking" section showing which tools the agent called (impressive for judges)
  - `<ChatInput />` — text input + mic button for voice
  - `<ActionCard />` — in-chat interactive cards (e.g., "View Risk Map" button that navigates to `/map`)
- **Navigation control:** Agent responses can include `navigation_action` metadata that the UI interprets to navigate or highlight elements

#### Screen 4: Risk Map (`/map`)
- **Layout:** Full-screen MapLibre GL map with overlay controls
- **Components:**
  - `<MapView />` — MapLibre GL JS, centered on user location
  - `<RiskOverlay />` — GeoJSON polygons colored by risk level (green/yellow/orange/red)
  - `<LayerControls />` — toggle: flood, cyclone, heatwave, air quality
  - `<LocationSearch />` — search bar for navigating to a location
  - `<RiskLegend />` — color scale legend
  - `<RiskDetailSheet />` — bottom sheet on polygon tap: probability, confidence, advisory, sources

#### Screen 5: Alerts (`/alerts`)
- **Layout:** Reverse-chronological list
- **Components:**
  - `<AlertCard />` — severity icon, title, time, affected area, probability
  - `<AlertDetail />` — expanded view with full advisory, recommended actions, and source attribution
  - Filter chips: All | Critical | Warning | Watch | Info

### 4.3 Component Architecture

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (bottom nav, theme)
│   ├── page.tsx                  # Home / Weather Dashboard
│   ├── chat/
│   │   └── page.tsx              # Chat screen
│   ├── map/
│   │   └── page.tsx              # Risk map screen
│   ├── alerts/
│   │   └── page.tsx              # Alert list screen
│   ├── onboarding/
│   │   └── page.tsx              # Voice onboarding
│   └── api/                      # BFF API routes (proxy to FastAPI)
│       ├── chat/route.ts         # Chat endpoint (streaming)
│       └── weather/route.ts      # Weather data proxy
├── components/
│   ├── ui/                       # Primitives (Button, Card, Sheet, Badge)
│   ├── weather/                  # CurrentWeather, HourlyForecast, WeatherIcon
│   ├── risk/                     # RiskBanner, RiskCard, RiskOverlay
│   ├── chat/                     # MessageList, AgentMessage, ChatInput, ToolTrace, ActionCard
│   ├── map/                      # MapView, LayerControls, RiskLegend, RiskDetailSheet
│   ├── alerts/                   # AlertCard, AlertDetail, AlertFilters
│   └── onboarding/               # VoiceMic, LanguageGrid, LocationPrompt
├── hooks/
│   ├── useWeather.ts             # SWR hook for weather data
│   ├── useChat.ts                # Streaming chat hook (SSE)
│   ├── useLocation.ts            # Geolocation hook with permission handling
│   ├── useLanguage.ts            # i18n context hook
│   └── useRiskMap.ts             # Map data + interaction hook
├── lib/
│   ├── api.ts                    # API client (fetch wrapper)
│   ├── i18n.ts                   # Internationalization setup
│   ├── mapConfig.ts              # MapLibre GL configuration
│   └── types.ts                  # Shared TypeScript types
├── styles/
│   ├── globals.css               # CSS custom properties, reset, design tokens
│   ├── components.css            # Component-level styles
│   └── themes.css                # Light/dark theme definitions
└── public/
    ├── manifest.json             # PWA manifest
    ├── sw.js                     # Service worker
    └── icons/                    # PWA icons (192, 512)
```

### 4.4 Design System Tokens

```css
/* Core design tokens for WeatherGPT */
:root {
  /* Risk severity palette — DO NOT change arbitrarily, these match NDMA color codes */
  --risk-critical: hsl(0, 85%, 50%);      /* Red */
  --risk-severe:   hsl(25, 95%, 53%);     /* Orange */
  --risk-moderate: hsl(45, 100%, 50%);    /* Yellow */
  --risk-low:      hsl(145, 65%, 42%);    /* Green */
  --risk-info:     hsl(210, 80%, 55%);    /* Blue */

  /* Brand */
  --primary:       hsl(220, 90%, 56%);
  --primary-dark:  hsl(220, 90%, 40%);
  --surface:       hsl(220, 20%, 98%);
  --surface-dark:  hsl(220, 25%, 10%);

  /* Typography (Google Fonts: Inter) */
  --font-sans: 'Inter', system-ui, sans-serif;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;

  /* Spacing (4px grid) */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;

  /* Elevation */
  --shadow-sm: 0 1px 2px hsl(0 0% 0% / 0.05);
  --shadow-md: 0 4px 12px hsl(0 0% 0% / 0.1);
  --shadow-lg: 0 12px 40px hsl(0 0% 0% / 0.15);

  /* Border radius */
  --radius-sm: 0.5rem;
  --radius-md: 0.75rem;
  --radius-lg: 1rem;
  --radius-full: 9999px;
}
```

---

## 5. Prototype vs. Deferred Scope

### ✅ Prototype (Build for Demo)

| Feature | Complexity | Demo Value |
|---------|-----------|------------|
| Voice onboarding + language detection | Medium | 🔥 Very High |
| Conversational chat with tool-calling traces | High | 🔥 Very High |
| Weather dashboard (current + hourly) | Low | Medium |
| Risk engine with probability/confidence | Medium | 🔥 Very High |
| Risk map with GeoJSON overlay | Medium | High |
| Push notification (single alert) | Low | Medium |
| Agent-controlled navigation ("show me the risk map") | Medium | High |

### ⏸️ Deferred (Slides / Roadmap Only)

| Feature | Why Defer |
|---------|-----------|
| IVR/voice call alerts | Twilio free trial is too limited; demo with mock UI |
| SMS broadcasting | Same Twilio limitation; show the queue architecture in slides |
| Radio integration | No API exists; this is a partnership, not a feature |
| Full offline support | Service worker caching is weeks of work; show "offline indicator" only |
| Multimodal image/video input | Cool but not core to weather intelligence; defer to v2 |
| User authentication | Not needed for demo; use anonymous sessions |
| Multi-user role management | Show different profiles via a toggle, not a full auth system |
| Historical weather data | Focus on forecasts and current conditions |
| Capacitor native packaging | PWA is sufficient for demo; Capacitor is a post-hackathon step |

---

## 6. External Services & Open-Source Integrations

### Weather Data APIs (Free)

| Service | Use Case | Rate Limit | Notes |
|---------|----------|------------|-------|
| [Open-Meteo](https://open-meteo.com/) | Primary weather data: current, hourly, daily forecasts, ensemble models | 10K/day, no key | Global coverage, 1-2km resolution, CC BY 4.0 |
| [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api) | River discharge forecasts for flood risk | Included above | GloFAS data, 5km resolution |
| [Open-Meteo Air Quality](https://open-meteo.com/en/docs/air-quality-api) | AQI, PM2.5, PM10, ozone | Included above | CAMS European data |
| [IMD API](https://api.imd.gov.in/) | India-specific warnings, cyclone bulletins | Requires registration | Official Indian met data; use as secondary source |

### Open-Source Projects to Integrate

| Project | Purpose | License |
|---------|---------|---------|
| [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) | Interactive WebGL maps | BSD-3 |
| [OpenFreeMap](https://openfreemap.org/) or [Protomaps](https://protomaps.com/) | Free vector tile hosting (no Mapbox key needed) | Various open |
| [next-pwa](https://github.com/shadowwalker/next-pwa) or `@serwist/next` | PWA support for Next.js (service worker, manifest) | MIT |
| [Turf.js](https://turfjs.org/) | Client-side geospatial analysis (point-in-polygon, buffers) | MIT |
| [GeoJSON.io](https://geojson.io/) | Tool for creating demo risk zone GeoJSON files | — |
| [Natural Earth Data](https://www.naturalearthdata.com/) | Free admin boundary shapefiles (country/state/district) | Public domain |

### AI / NLP

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| Gemini 3.7 Flash | Agent orchestration, tool calling, response generation | Generous free tier |
| Gemini 3.5 Transcribe | Speech-to-text with language detection | Free tier available |
| Gemini (audio input) | Direct audio understanding for voice onboarding | Via multimodal input |

---

## 7. Weather Data Ingestion & Normalization Layer

### 7.1 Architecture

```mermaid
graph LR
    subgraph "Data Sources"
        OM_API["Open-Meteo API"]
        IMD_API["IMD API"]
        MANUAL["Manual/Static<br/>(Threshold Tables)"]
    end

    subgraph "Ingestion Layer"
        FETCH["Scheduled Fetcher<br/>(APScheduler / Cron)"]
        NORM["Normalizer"]
        VALID["Validator"]
    end

    subgraph "Storage"
        CACHE["Redis Cache<br/>(TTL: 15 min)"]
        DB["PostgreSQL<br/>(Historical)"]
    end

    OM_API --> FETCH
    IMD_API --> FETCH
    MANUAL --> DB
    FETCH --> NORM --> VALID --> CACHE
    VALID --> DB
```

### 7.2 Normalized Weather Schema

All weather data from any source is normalized into this canonical schema before storage or consumption:

```python
# Canonical weather data model
class NormalizedWeather(BaseModel):
    """All weather data, regardless of source, is normalized to this schema."""
    
    # Identity
    location: GeoPoint              # lat, lon
    location_name: str              # "Mumbai, Maharashtra"
    timestamp: datetime             # UTC
    valid_from: datetime            # Forecast validity window start
    valid_to: datetime              # Forecast validity window end
    source: str                     # "open-meteo" | "imd" | "ensemble"
    model: str | None               # "ECMWF IFS" | "GFS" | "ICON"
    
    # Core parameters (SI units, always)
    temperature_c: float
    feels_like_c: float
    humidity_pct: float             # 0-100
    pressure_hpa: float
    wind_speed_kmh: float
    wind_direction_deg: float
    wind_gust_kmh: float | None
    precipitation_mm: float         # Accumulated for the period
    precipitation_probability_pct: float  # 0-100
    cloud_cover_pct: float
    visibility_m: float
    uv_index: float
    
    # Extended (nullable — not all sources provide these)
    soil_moisture_m3: float | None
    river_discharge_m3s: float | None
    aqi: int | None
    pm25: float | None
    
    # Confidence metadata
    data_age_seconds: int           # How stale is this data?
    source_reliability: float       # 0.0-1.0, pre-configured per source
```

### 7.3 Normalization Rules

| Rule | Detail |
|------|--------|
| **Units** | Always convert to SI on ingestion. Open-Meteo already uses SI; IMD may use knots (wind) — convert to km/h. |
| **Timezone** | Store all timestamps in UTC. Convert to local only at the presentation layer. |
| **Missing data** | Use `None`, never 0 or -999. The risk engine must handle `None` gracefully. |
| **Source tagging** | Every data point carries its source and model name. The risk engine can weight sources differently. |
| **Caching strategy** | Redis TTL = 15 minutes for current weather, 1 hour for daily forecasts, 6 hours for weekly. |
| **Staleness** | If cached data is older than 2× TTL, fetch fresh. If the API is down, serve stale with a `⚠️ Data may be outdated` flag. |

### 7.4 Ingestion Schedule

| Data Type | Frequency | Source | Storage |
|-----------|-----------|--------|---------|
| Current conditions | Every 15 min (on-demand + cache) | Open-Meteo | Redis (TTL 15m) |
| Hourly forecast (48h) | Every 1 hour | Open-Meteo | Redis (TTL 1h) |
| Daily forecast (7d) | Every 6 hours | Open-Meteo | Redis (TTL 6h) |
| Flood discharge | Every 6 hours | Open-Meteo Flood API | PostgreSQL + Redis |
| IMD warnings | Every 30 min (poll) | IMD API | PostgreSQL |
| Air quality | Every 1 hour | Open-Meteo AQ | Redis (TTL 1h) |

---

## 8. Probability/Confidence Risk Engine

### 8.1 Design Philosophy

> **The risk engine is entirely deterministic.** It takes normalized weather parameters as input, applies threshold-based rules derived from published meteorological standards (NDMA, IMD, WMO), and outputs probability + confidence scores. The LLM NEVER computes risk scores.

### 8.2 Risk Categories

```python
class HazardType(str, Enum):
    FLOOD = "flood"
    CYCLONE = "cyclone"
    HEATWAVE = "heatwave"
    COLD_WAVE = "cold_wave"
    THUNDERSTORM = "thunderstorm"
    AIR_QUALITY = "air_quality"
```

### 8.3 Threshold Architecture

Each hazard type has a set of parameter thresholds that map to severity levels. These are stored in the database as configurable rules, not hardcoded:

```python
# Example: Flood risk thresholds (based on IMD/CWC published criteria)
FLOOD_THRESHOLDS = {
    "parameters": {
        "precipitation_mm_24h": {
            "watch":    {"min": 64.5,  "max": 115.5},   # Heavy rain
            "warning":  {"min": 115.5, "max": 204.4},   # Very heavy rain
            "critical": {"min": 204.4, "max": None},     # Extremely heavy rain
        },
        "river_discharge_m3s": {
            "watch":    {"percentile": 0.75},
            "warning":  {"percentile": 0.90},
            "critical": {"percentile": 0.95},
        },
        "soil_moisture_m3": {
            "amplifier": True,  # High soil moisture amplifies flood risk
            "saturation_threshold": 0.45,
        }
    }
}
```

### 8.4 Scoring Algorithm

```
RISK SCORING PIPELINE
=====================

1. PARAMETER EXTRACTION
   For each HazardType, extract relevant parameters from NormalizedWeather.

2. INDIVIDUAL PARAMETER SCORING
   For each parameter, compute a raw score (0.0 - 1.0) based on where the
   value falls within the threshold ranges:
   
   score = 0.0                          if value < watch_min
   score = linear_interp(0.3, 0.6)     if watch_min ≤ value < warning_min
   score = linear_interp(0.6, 0.85)    if warning_min ≤ value < critical_min
   score = sigmoid_cap(0.85, 0.99)     if value ≥ critical_min

3. MULTI-PARAMETER AGGREGATION
   Combine individual scores using weighted average:
   
   P(hazard) = Σ(wᵢ × scoreᵢ) / Σ(wᵢ)
   
   Where weights are defined per hazard type (e.g., precipitation is 
   weighted 3× higher than soil moisture for flood risk).

4. AMPLIFIER APPLICATION
   If amplifier parameters (e.g., saturated soil) are active, multiply:
   
   P(hazard) = min(P(hazard) × amplifier_factor, 0.99)

5. CONFIDENCE CALCULATION
   Confidence reflects data quality and agreement, NOT the risk level:
   
   confidence = f(
       data_freshness,       # Newer data → higher confidence
       source_count,         # More agreeing sources → higher confidence
       forecast_horizon,     # Nearer forecast → higher confidence
       parameter_coverage    # More parameters available → higher confidence
   )
   
   confidence ∈ {"very_low", "low", "medium", "high", "very_high"}

6. OUTPUT
   RiskAssessment {
       hazard_type: HazardType
       probability: float       # 0.0 - 1.0
       confidence: Confidence
       severity: Severity       # watch | warning | critical
       parameters_used: dict    # For transparency/explainability
       advisory: str            # Generated by LLM from this structured data
       valid_until: datetime
   }
```

### 8.5 Alert Thresholds (When to Trigger)

| Severity | Probability | Action |
|----------|------------|--------|
| **Info** | P < 0.3 | Display on dashboard only |
| **Watch** | 0.3 ≤ P < 0.6 | Yellow banner, optional push |
| **Warning** | 0.6 ≤ P < 0.8 | Orange banner, push notification |
| **Critical** | P ≥ 0.8 | Red banner, push + audio alert, full-screen interstitial |

---

## 9. PostGIS / GIS Data Architecture

### 9.1 Schema Design

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_raster;

-- Administrative boundaries (vector)
CREATE TABLE admin_boundaries (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    name_local VARCHAR(255),          -- Local language name
    level INTEGER NOT NULL,           -- 0=country, 1=state, 2=district, 3=subdistrict
    parent_id INTEGER REFERENCES admin_boundaries(id),
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL,
    population INTEGER,
    area_km2 FLOAT
);
CREATE INDEX idx_admin_geom ON admin_boundaries USING GIST(geom);

-- Weather stations / observation points (vector)
CREATE TABLE weather_stations (
    id SERIAL PRIMARY KEY,
    station_code VARCHAR(50) UNIQUE,
    name VARCHAR(255),
    source VARCHAR(50),               -- "imd" | "open-meteo-grid"
    geom GEOMETRY(Point, 4326) NOT NULL,
    elevation_m FLOAT,
    active BOOLEAN DEFAULT TRUE
);
CREATE INDEX idx_station_geom ON weather_stations USING GIST(geom);

-- Risk zones (vector — generated by risk engine)
CREATE TABLE risk_zones (
    id SERIAL PRIMARY KEY,
    hazard_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,    -- watch | warning | critical
    probability FLOAT NOT NULL,
    confidence VARCHAR(20) NOT NULL,
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL,
    valid_from TIMESTAMP WITH TIME ZONE NOT NULL,
    valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
    metadata JSONB,                   -- Parameters, sources, thresholds used
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_risk_geom ON risk_zones USING GIST(geom);
CREATE INDEX idx_risk_time ON risk_zones (valid_from, valid_until);
CREATE INDEX idx_risk_hazard ON risk_zones (hazard_type, severity);

-- User locations (vector)
CREATE TABLE user_locations (
    id SERIAL PRIMARY KEY,
    session_id UUID NOT NULL,
    label VARCHAR(100),               -- "Home", "Office", "Farm"
    geom GEOMETRY(Point, 4326) NOT NULL,
    admin_boundary_id INTEGER REFERENCES admin_boundaries(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alert log (for audit trail)
CREATE TABLE alert_log (
    id SERIAL PRIMARY KEY,
    risk_zone_id INTEGER REFERENCES risk_zones(id),
    channel VARCHAR(20),              -- "push" | "sms" | "ivr" | "in-app"
    recipients_count INTEGER,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    delivery_status VARCHAR(20)       -- "sent" | "delivered" | "failed"
);

-- Hazard threshold configurations (editable by domain experts)
CREATE TABLE hazard_thresholds (
    id SERIAL PRIMARY KEY,
    hazard_type VARCHAR(50) NOT NULL,
    parameter VARCHAR(100) NOT NULL,
    watch_min FLOAT,
    watch_max FLOAT,
    warning_min FLOAT,
    warning_max FLOAT,
    critical_min FLOAT,
    critical_max FLOAT,
    weight FLOAT DEFAULT 1.0,
    region_geom GEOMETRY(MultiPolygon, 4326),  -- NULL = global, else region-specific
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 9.2 Raster vs. Vector Strategy

| Data Type | Storage | Rationale |
|-----------|---------|-----------|
| **Admin boundaries** | PostGIS vector (MultiPolygon) | Standard, queryable, joins with risk zones |
| **Weather station locations** | PostGIS vector (Point) | Simple, indexable |
| **Risk zones** | PostGIS vector (MultiPolygon) | Generated by risk engine, needs spatial queries |
| **Weather grid data** (temperature fields, precip fields) | **NOT in PostGIS.** Store as GeoJSON files or fetch on-demand from Open-Meteo | Raster-in-PostGIS is too heavy for a hackathon; Open-Meteo serves gridded data via its API |
| **Base map tiles** | External tile server (OpenFreeMap) | No self-hosting needed |
| **Elevation / terrain** | Defer | Not needed for prototype |

> [!IMPORTANT]
> **Prototype shortcut:** For the hackathon, pre-load ~30 district boundaries (GeoJSON) for one state (e.g., Maharashtra). Don't load all-India admin boundaries — it's unnecessary and slow.

### 9.3 Key Spatial Queries

```sql
-- "What risk zones affect this user's location?"
SELECT rz.hazard_type, rz.severity, rz.probability, rz.confidence
FROM risk_zones rz
WHERE ST_Contains(rz.geom, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326))
  AND NOW() BETWEEN rz.valid_from AND rz.valid_until
ORDER BY rz.probability DESC;

-- "Get GeoJSON for all active risk zones" (for map overlay)
SELECT jsonb_build_object(
    'type', 'FeatureCollection',
    'features', jsonb_agg(
        jsonb_build_object(
            'type', 'Feature',
            'geometry', ST_AsGeoJSON(geom)::jsonb,
            'properties', jsonb_build_object(
                'hazard_type', hazard_type,
                'severity', severity,
                'probability', probability,
                'confidence', confidence
            )
        )
    )
) AS geojson
FROM risk_zones
WHERE NOW() BETWEEN valid_from AND valid_until;
```

---

## 10. Agent / Tool-Calling Architecture

### 10.1 Agent Design

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as FastAPI
    participant G as Gemini Agent
    participant T as Tool Registry
    participant W as Weather Service
    participant R as Risk Engine
    participant GIS as GIS Service

    U->>FE: "What's the flood risk in Mumbai?"
    FE->>API: POST /api/chat {message, location, language}
    API->>G: Gemini with system prompt + tools + message
    
    Note over G: Gemini decides to call tools
    G->>T: call get_weather(location="Mumbai")
    T->>W: Fetch weather data
    W-->>T: NormalizedWeather
    T-->>G: Weather result
    
    G->>T: call assess_risk(location="Mumbai", hazard="flood")
    T->>R: Run risk engine
    R-->>T: RiskAssessment{probability=0.78, confidence="high"}
    T-->>G: Risk result
    
    G->>T: call get_risk_map_url(location="Mumbai", hazard="flood")
    T->>GIS: Generate map link
    GIS-->>T: Map URL + GeoJSON
    T-->>G: Map result
    
    Note over G: Gemini synthesizes response
    G-->>API: Response + tool traces + navigation_action
    API-->>FE: Streamed response (SSE)
    FE-->>U: "Mumbai has a 78% flood risk (High confidence)..." + Risk Map card + tool trace
```

### 10.2 Tool Definitions

```python
# Tool definitions for Gemini function calling
TOOLS = [
    {
        "name": "get_current_weather",
        "description": "Get current weather conditions for a location. Returns temperature, humidity, wind, precipitation, and other meteorological data. Use this when the user asks about current weather.",
        "parameters": {
            "type": "object",
            "properties": {
                "latitude": {"type": "number", "description": "Latitude of the location"},
                "longitude": {"type": "number", "description": "Longitude of the location"},
                "location_name": {"type": "string", "description": "Human-readable location name"}
            },
            "required": ["latitude", "longitude"]
        }
    },
    {
        "name": "get_weather_forecast",
        "description": "Get hourly or daily weather forecast. Returns forecast data for the next 48 hours (hourly) or 7 days (daily).",
        "parameters": {
            "type": "object",
            "properties": {
                "latitude": {"type": "number"},
                "longitude": {"type": "number"},
                "forecast_type": {"type": "string", "enum": ["hourly", "daily"]},
                "days": {"type": "integer", "description": "Number of forecast days (1-7)"}
            },
            "required": ["latitude", "longitude", "forecast_type"]
        }
    },
    {
        "name": "assess_risk",
        "description": "Assess the risk of a specific weather hazard at a location. Returns probability (0-1), confidence level, severity, and contributing factors. ALWAYS use this tool instead of calculating risk yourself.",
        "parameters": {
            "type": "object",
            "properties": {
                "latitude": {"type": "number"},
                "longitude": {"type": "number"},
                "hazard_type": {"type": "string", "enum": ["flood", "cyclone", "heatwave", "cold_wave", "thunderstorm", "air_quality"]},
            },
            "required": ["latitude", "longitude", "hazard_type"]
        }
    },
    {
        "name": "get_risk_map_data",
        "description": "Get GeoJSON data for active risk zones to display on a map. Use when the user asks to see the risk map, a visual, or a map of affected areas.",
        "parameters": {
            "type": "object",
            "properties": {
                "hazard_type": {"type": "string", "enum": ["flood", "cyclone", "heatwave", "cold_wave", "thunderstorm", "air_quality", "all"]},
                "bounds": {
                    "type": "object",
                    "description": "Map bounding box",
                    "properties": {
                        "north": {"type": "number"},
                        "south": {"type": "number"},
                        "east": {"type": "number"},
                        "west": {"type": "number"}
                    }
                }
            },
            "required": ["hazard_type"]
        }
    },
    {
        "name": "get_contextual_advisory",
        "description": "Generate a contextual advisory for a specific user profile type (farmer, fisherman, commuter, disaster authority). Returns actionable recommendations based on current weather and risk conditions.",
        "parameters": {
            "type": "object",
            "properties": {
                "latitude": {"type": "number"},
                "longitude": {"type": "number"},
                "user_profile": {"type": "string", "enum": ["farmer", "fisherman", "commuter", "authority", "general"]},
                "hazard_type": {"type": "string"}
            },
            "required": ["latitude", "longitude", "user_profile"]
        }
    },
    {
        "name": "navigate_app",
        "description": "Navigate the user to a specific screen in the application. Use when the user asks to 'show me', 'open', or 'go to' a specific view.",
        "parameters": {
            "type": "object",
            "properties": {
                "screen": {"type": "string", "enum": ["home", "risk_map", "alerts", "settings"]},
                "params": {"type": "object", "description": "Optional parameters for the target screen (e.g., hazard_type filter, location)"}
            },
            "required": ["screen"]
        }
    }
]
```

### 10.3 System Prompt

```
You are WeatherGPT, a weather decision-intelligence assistant. You help users understand weather conditions, assess risks, and take action.

CRITICAL RULES:
1. NEVER invent weather data. ALWAYS call get_current_weather or get_weather_forecast to get real data.
2. NEVER calculate risk scores yourself. ALWAYS call assess_risk to get probability and confidence.
3. When the user asks about risk, flood, cyclone, heatwave — call assess_risk first.
4. When the user asks to see a map or visual — call get_risk_map_data and include a navigation action.
5. Always cite the data source and confidence level in your response.
6. Respond in the user's detected language ({detected_language}).
7. For critical risks (probability ≥ 0.8), always recommend specific protective actions.
8. Keep responses concise and actionable — this is a mobile interface.

RESPONSE FORMAT:
- Use short paragraphs, bullet points for actions
- Include probability and confidence when discussing risk
- When relevant, include a navigation_action to guide the user to the right screen
```

### 10.4 Conversational UI Navigation System

The agent can include a `navigation_action` in its response metadata. The frontend interprets this:

```typescript
// Agent response structure
interface AgentResponse {
  text: string;                    // The message text (may contain markdown)
  tool_calls: ToolCall[];          // List of tools the agent invoked
  navigation_action?: {
    screen: "home" | "risk_map" | "alerts" | "settings";
    params?: Record<string, any>;  // e.g., { hazard_type: "flood", center: [19.07, 72.87] }
  };
  cards?: ActionCard[];            // Inline interactive cards
}

// Frontend handler
function handleAgentResponse(response: AgentResponse) {
  // 1. Render the message text
  appendMessage(response.text);
  
  // 2. Show tool trace (collapsible)
  if (response.tool_calls.length > 0) {
    renderToolTrace(response.tool_calls);
  }
  
  // 3. Render inline action cards
  if (response.cards) {
    response.cards.forEach(card => renderActionCard(card));
  }
  
  // 4. Handle navigation (show a "Navigate" button, don't auto-navigate)
  if (response.navigation_action) {
    renderNavigationSuggestion(response.navigation_action);
  }
}
```

> [!TIP]
> **Don't auto-navigate.** When the agent suggests navigation, show a prominent button like "📍 Open Risk Map" in the chat. Auto-navigating away from chat is disorienting.

---

## 11. Multilingual Voice Onboarding

### 11.1 Flow

```mermaid
stateDiagram-v2
    [*] --> SplashScreen
    SplashScreen --> VoicePrompt: First launch
    SplashScreen --> Home: Returning user
    
    VoicePrompt --> Recording: User taps mic
    VoicePrompt --> LanguageGrid: User taps "Choose language"
    
    Recording --> Processing: 3-5 sec audio captured
    Processing --> LanguageDetected: Gemini transcribes + identifies language
    Processing --> FallbackGrid: Detection failed / low confidence
    
    LanguageDetected --> Greeting: Show greeting in detected language
    LanguageGrid --> Greeting: User selects language
    FallbackGrid --> LanguageGrid: Show manual selector
    
    Greeting --> LocationPermission: User confirms language
    LocationPermission --> ProfileSelect: Permission granted
    LocationPermission --> ProfileSelect: Permission denied (use IP geolocation)
    ProfileSelect --> Home: Setup complete
```

### 11.2 Technical Implementation

```python
# Backend endpoint for voice onboarding
@app.post("/api/v1/onboarding/voice")
async def process_voice_onboarding(audio: UploadFile):
    """
    1. Receive audio blob from frontend (WebM/OGG)
    2. Send to Gemini with instruction to transcribe AND detect language
    3. Return detected language + greeting
    """
    audio_bytes = await audio.read()
    
    response = client.models.generate_content(
        model="gemini-3.7-flash",
        contents=[
            {
                "role": "user",
                "parts": [
                    {"text": "Listen to this audio. Transcribe what the person said and identify the language. Respond in JSON: {\"language_code\": \"hi\", \"language_name\": \"Hindi\", \"transcription\": \"...\", \"confidence\": 0.95, \"greeting\": \"नमस्ते! मैं WeatherGPT हूं।\"}"},
                    {"inline_data": {"mime_type": "audio/webm", "data": base64.b64encode(audio_bytes).decode()}}
                ]
            }
        ],
        config={"response_mime_type": "application/json"}
    )
    
    return response  # {language_code, language_name, transcription, confidence, greeting}
```

### 11.3 Supported Languages (Prototype)

| Language | Code | Gemini Support | Priority |
|----------|------|----------------|----------|
| English | `en` | ✅ Excellent | P0 (Default) |
| Hindi | `hi` | ✅ Good | P0 |
| Marathi | `mr` | ✅ Good | P1 |
| Tamil | `ta` | ✅ Good | P1 |
| Bengali | `bn` | ✅ Good | P1 |
| Telugu | `te` | ✅ Good | P2 |

### 11.4 Frontend Voice Recording

```typescript
// Simplified voice recording hook
function useVoiceRecording() {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  
  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
    const chunks: Blob[] = [];
    
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      const audioBlob = new Blob(chunks, { type: "audio/webm" });
      sendToBackend(audioBlob);
    };
    
    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
    
    // Auto-stop after 5 seconds
    setTimeout(() => stopRecording(), 5000);
  }
  
  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }
  
  return { isRecording, startRecording, stopRecording };
}
```

---

## 12. Alert / IVR Architecture & Offline Limitations

### 12.1 Alert Pipeline

```mermaid
graph TB
    RISK["Risk Engine<br/>P ≥ threshold"] --> ALERT_SVC["Alert Service"]
    
    ALERT_SVC --> DEDUP["Deduplication<br/>(Don't re-alert same risk)"]
    DEDUP --> ROUTER["Channel Router"]
    
    ROUTER --> PUSH["Push Notification<br/>(FCM — FREE)"]
    ROUTER --> INAPP["In-App Alert<br/>(WebSocket/SSE)"]
    ROUTER --> SMS_Q["SMS Queue<br/>(Twilio — DEFERRED)"]
    ROUTER --> IVR_Q["IVR Queue<br/>(Twilio — DEFERRED)"]
    
    PUSH --> USER["User Device"]
    INAPP --> USER
    SMS_Q -.-> TWILIO["Twilio API"]
    IVR_Q -.-> TWILIO
    
    style SMS_Q stroke-dasharray: 5 5
    style IVR_Q stroke-dasharray: 5 5
    style TWILIO stroke-dasharray: 5 5
```

### 12.2 Push Notification (Prototype — Implemented)

```python
# Alert service — push notification via FCM
class AlertService:
    async def send_push(self, risk: RiskAssessment, user_tokens: list[str]):
        message = messaging.MulticastMessage(
            tokens=user_tokens,
            notification=messaging.Notification(
                title=f"⚠️ {risk.severity.upper()}: {risk.hazard_type.title()} Risk",
                body=f"{risk.probability*100:.0f}% probability in your area. {risk.advisory_summary}",
            ),
            data={
                "risk_zone_id": str(risk.id),
                "hazard_type": risk.hazard_type,
                "severity": risk.severity,
                "screen": "alerts",  # Deep link target
            },
            android=messaging.AndroidConfig(priority="high"),
        )
        response = messaging.send_each_for_multicast(message)
```

### 12.3 IVR Architecture (Deferred — Design Only)

```
IVR FLOW (Twilio TwiML):
1. System dials registered phone number
2. Greeting in user's detected language (TTS)
3. "This is WeatherGPT. There is a [SEVERITY] [HAZARD] alert for [AREA]."
4. "The probability is [X]%. [ADVISORY_SUMMARY]."
5. "Press 1 to repeat. Press 2 for more details. Press 3 to confirm receipt."
6. Log confirmation to alert_log table.

ESTIMATED COST (Twilio):
- Voice: ~$0.013/min outbound (India)
- SMS: ~$0.04/message (India)
- For 10,000 recipients: ~$130 voice, ~$400 SMS
```

### 12.4 No-Connectivity Limitations — Honest Assessment

| Capability | Online | PWA Offline | True Offline (No Network) |
|-----------|--------|-------------|--------------------------|
| View cached weather | ✅ | ✅ (if previously loaded) | ✅ (stale data) |
| Chat with agent | ✅ | ❌ (requires API) | ❌ |
| View risk map | ✅ | ⚠️ (cached tiles only, no update) | ❌ (no tile loading) |
| Receive push alert | ✅ | ✅ (via service worker) | ❌ |
| Receive SMS/IVR alert | ✅ | N/A (phone network) | ✅ (SMS works without internet) |
| Voice onboarding | ✅ | ❌ (requires API) | ❌ |

> [!WARNING]
> **Honest limitation:** True offline support for a weather app is fundamentally limited because weather data *must come from a network*. The best we can do is:
> 1. **Aggressive caching** — Service worker caches last-known weather + risk data
> 2. **Offline indicator** — Clear UI showing "Data last updated X hours ago"
> 3. **SMS/IVR fallback** — These work over cellular (2G is sufficient), not internet
> 4. **Pre-downloaded risk advisories** — Cache advisories for the user's location as static text
>
> Do NOT claim "full offline support" in the pitch. Say: "Multi-channel alerting ensures reach even in low-connectivity scenarios through SMS and IVR fallbacks."

---

## 13. PWA & Capacitor Architecture

### 13.1 PWA Configuration

```json
// public/manifest.json
{
  "name": "WeatherGPT",
  "short_name": "WeatherGPT",
  "description": "Weather Decision Intelligence & Disaster Management",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0a0f1c",
  "theme_color": "#3b82f6",
  "orientation": "portrait",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### 13.2 Service Worker Strategy

| Resource | Strategy | Rationale |
|----------|----------|-----------|
| App shell (HTML, CSS, JS) | **Cache-First** | Fast load, update in background |
| API responses (weather data) | **Network-First, Cache Fallback** | Always try fresh, serve stale if offline |
| Map tiles | **Cache-First** | Tiles don't change frequently; cache aggressively |
| Fonts / icons | **Cache-First** | Static assets, never change |
| Chat API | **Network-Only** | Cannot meaningfully cache AI responses |

### 13.3 Capacitor Integration (Post-Hackathon)

| Web API | PWA Support | Capacitor Native | Notes |
|---------|-------------|-----------------|-------|
| Geolocation | ✅ | ✅ (more accurate) | PWA is sufficient for prototype |
| Push Notifications | ⚠️ (limited iOS) | ✅ | Capacitor needed for reliable iOS push |
| Microphone (voice) | ✅ | ✅ | `getUserMedia` works in modern browsers |
| Offline storage | ✅ (IndexedDB) | ✅ (SQLite plugin) | PWA is sufficient |
| Haptic feedback | ❌ | ✅ | Nice-to-have, not critical |
| Background fetch | ⚠️ (limited) | ✅ | For periodic weather updates |

> [!TIP]
> **For the hackathon:** Use the PWA as-is. No Capacitor packaging needed. PWA "Add to Home Screen" is sufficient for a mobile demo. Capacitor packaging is a 1-day task after the hackathon.

### 13.4 Next.js PWA Setup

Use the `@serwist/next` package (successor to `next-pwa`):
```bash
npm install @serwist/next @serwist/sw
```

---

## 14. Security, Privacy, Scalability & Reliability

### 14.1 Security

| Concern | Mitigation |
|---------|-----------|
| API key exposure | Store all API keys in environment variables. Next.js API routes (BFF) proxy requests to FastAPI — frontend never touches external APIs directly |
| LLM prompt injection | Gemini system prompt includes explicit boundaries ("NEVER calculate risk yourself"). Tool outputs are structured (JSON), not free-text. Validate tool call parameters server-side |
| Location data privacy | Store locations with session IDs (anonymous), not user accounts. Purge session data after 30 days. Location is sent only when user grants permission |
| CORS | FastAPI CORS middleware allows only the Next.js origin |
| Rate limiting | FastAPI middleware: 60 req/min per IP for chat, 120 req/min for weather data |
| XSS in chat | Sanitize all agent-generated HTML/markdown before rendering. Use a safe markdown renderer with no raw HTML support |

### 14.2 Privacy

- **No PII collection in prototype.** No auth, no email, no phone numbers stored.
- **Location handling:** Browser geolocation API requires explicit user consent. We also support manual location entry as an alternative.
- **Analytics:** None in prototype. If added later, use privacy-respecting analytics (e.g., Plausible, self-hosted).

### 14.3 Scalability Considerations (Post-Hackathon)

| Bottleneck | Solution |
|-----------|---------|
| LLM latency (1-3s per chat turn) | Stream responses via SSE; show typing indicator |
| Weather API rate limits (10K/day) | Redis cache with TTL; batch requests for multiple users in same region |
| PostGIS query performance | GIST indexes on all geometry columns; partition risk_zones by time |
| Concurrent users | FastAPI async handlers; horizontal scaling via Docker replicas |
| Push notification throughput | FCM handles batching natively; no bottleneck until 100K+ users |

### 14.4 Reliability

| Failure Scenario | Handling |
|-----------------|---------|
| Open-Meteo API down | Serve cached data with staleness warning; try IMD as fallback |
| Gemini API down | Show "AI assistant temporarily unavailable" in chat; weather dashboard and risk map continue working (they don't need Gemini) |
| Database down | Redis serves cached weather data; new risk assessments fail gracefully |
| Redis down | Fall through to direct API calls (slower, higher latency) |

---

## 15. Phased Implementation Roadmap

### Phase 0: Project Setup (Day 0, ~2 hours)
- [ ] Initialize Next.js project with TypeScript
- [ ] Initialize FastAPI project with Poetry/pip
- [ ] Docker Compose: PostgreSQL + PostGIS + Redis
- [ ] Set up environment variables, `.env` files
- [ ] Establish folder structure per Section 4.3

### Phase 1: Core Backend (Day 0-1, ~6 hours)
- [ ] Weather Service: Open-Meteo integration + normalization
- [ ] Redis caching layer
- [ ] Risk engine: threshold config + scoring algorithm for flood + heatwave
- [ ] GIS: Load sample admin boundaries (1 state, ~30 districts)
- [ ] Risk zone generation: weather → risk engine → GeoJSON output
- [ ] FastAPI endpoints: `/weather`, `/risk`, `/risk-map`

### Phase 2: AI Agent (Day 1, ~4 hours)
- [ ] Gemini integration with `google-genai` Python SDK
- [ ] Tool definitions (6 tools per Section 10.2)
- [ ] System prompt engineering
- [ ] Chat endpoint with streaming (SSE)
- [ ] Tool execution loop: Gemini → tool call → execute → return result → Gemini
- [ ] Navigation action handling

### Phase 3: Frontend Foundation (Day 1-2, ~6 hours)
- [ ] Design system: CSS custom properties, typography, color palette
- [ ] Bottom tab navigation shell
- [ ] Home screen: `CurrentWeather`, `RiskBanner`, `HourlyForecast`
- [ ] API integration hooks (`useWeather`, `useChat`)
- [ ] Weather dashboard fully functional with live data

### Phase 4: Chat & Maps (Day 2, ~6 hours)
- [ ] Chat screen: `MessageList`, `ChatInput`, streaming message rendering
- [ ] `ToolTrace` component (collapsible tool call visualization)
- [ ] `ActionCard` component (in-chat interactive cards)
- [ ] Risk Map screen: MapLibre GL + GeoJSON overlay
- [ ] `RiskDetailSheet` (bottom sheet on polygon tap)
- [ ] Agent navigation actions → chat-to-map flow

### Phase 5: Voice Onboarding (Day 2-3, ~3 hours)
- [ ] Voice recording component (`useVoiceRecording` hook)
- [ ] Backend voice processing endpoint (Gemini audio)
- [ ] Language detection → app configuration flow
- [ ] Fallback language grid selector
- [ ] i18n setup (at minimum English + Hindi)

### Phase 6: Alerts & Polish (Day 3, ~4 hours)
- [ ] Alert service: risk threshold → FCM push notification
- [ ] Alerts screen: alert list with severity filtering
- [ ] PWA manifest + service worker (basic caching)
- [ ] Dark mode support
- [ ] Micro-animations: page transitions, loading states, risk pulse
- [ ] Error handling and edge cases
- [ ] Demo data seeding (ensure demo scenario works end-to-end)

### Phase 7: Demo Prep (Day 3, ~2 hours)
- [ ] End-to-end demo script: voice → chat → risk → map → alert
- [ ] Ensure demo works on mobile browser (Chrome Android / Safari iOS)
- [ ] Prepare slides for deferred features (IVR, offline, radio)
- [ ] Record backup video in case of live demo failure

---

## 16. Open Questions for Your Review

> [!IMPORTANT]
> **Q1: Geographic scope for prototype.** I recommend focusing on a single Indian state (e.g., Maharashtra — flood-prone, good weather data coverage) rather than all-India. Do you agree, or do you want broader coverage?

> [!IMPORTANT]
> **Q2: User profiles.** The advisory system can tailor advice for farmers, fishermen, commuters, and authorities. For the prototype, should we implement all four profile types, or focus on two (e.g., "general public" + "disaster authority")?

> [!IMPORTANT]
> **Q3: Hackathon timeline.** How many days/hours do we actually have? The roadmap above assumes ~3 full days of development. If we have more or less time, the phase priorities change.

> [!WARNING]
> **Q4: Gemini API key.** Do you already have a Gemini API key with sufficient quota? The prototype will make ~100-500 API calls during development and testing. The free tier should be sufficient, but confirm you have access.

> [!IMPORTANT]
> **Q5: Team size and skill distribution.** How many developers, and what's the frontend/backend split? This affects whether we parallelize Phase 1+3 or do them sequentially.
