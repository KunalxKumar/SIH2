# WeatherGPT — Disaster Intelligence Frontend (`SIH2`)

Interactive disaster intelligence and climate-risk dashboard built with **React 19**, **Vite 8**, **Leaflet**, and **Recharts**. Designed to run standalone out of the box using rich client-side demo datasets (`src/data/demoData.js`) and ready for live backend API integration.

![React](https://img.shields.io/badge/React-19-61DAFB)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![Mapping](https://img.shields.io/badge/Maps-React%20Leaflet-199900)

---

## Screens & Modules

- **Overview (`OverviewPage.jsx`):** Live weather summary, KPI weather cards, and composite risk cards.
- **Risk Map (`RiskPage.jsx` / `RiskMap.jsx`):** Interactive OpenStreetMap & Leaflet geospatial risk visualization with Nominatim location search and browser GPS support.
- **Alerts (`AlertsPage.jsx`):** Real-time disaster warnings and severity filtering with `sonner` toast notifications.
- **Agriculture (`AgriculturePage.jsx`):** Crop advisory and soil/weather impact views.
- **Climate (`ClimatePage.jsx`):** Historical and forecast climate trend charts powered by `recharts`.
- **AI Advisor (`AIAdvisorPage.jsx`):** Guided disaster-response assistant and quick command palette (`cmdk`).
- **Settings (`SettingsPage.jsx`):** Location, alert preferences, and UI configuration.

---

## Getting Started

```bash
git clone https://github.com/KunalxKumar/SIH2.git
cd SIH2

npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

---

## Backend Integration Contract

The frontend ships with demo telemetry in `src/data/demoData.js` and is structured to connect to backend endpoints:

- `GET /api/weather?lat=&lon=`
- `GET /api/forecast?lat=&lon=`
- `GET /api/risk?lat=&lon=`
- `GET /api/alerts?lat=&lon=`
- `GET /api/agriculture?lat=&lon=`
- `GET /api/climate?lat=&lon=`
