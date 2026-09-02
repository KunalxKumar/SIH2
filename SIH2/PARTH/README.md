# WeatherGPT Disaster Intelligence Frontend

## Run

```powershell
cd WeatherGPT
npm install
npm run dev
```

The app is intentionally usable before the backend exists. It includes demo weather/risk data, OpenStreetMap, location search through Nominatim, browser GPS, and all primary screens.

Screens: Overview, Risk Map, Alerts, Agriculture, Climate, AI Advisor, Settings.

Backend integration should replace the demo values with endpoints such as:

- GET /api/weather?lat=&lon=
- GET /api/forecast?lat=&lon=
- GET /api/risk?lat=&lon=
- GET /api/alerts?lat=&lon=
- GET /api/agriculture?lat=&lon=
- GET /api/climate?lat=&lon=
- POST /api/chat

The risk UI is designed around a future composite model using rainfall intensity, slope, soil moisture, land cover, drainage, terrain and exposure.
