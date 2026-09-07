import { useState, useCallback, useEffect } from "react";
import { getGPSLocation, reverseGeocode } from "../services/locationService";
import { locations, demo } from "../data/demoData";

export function useLocation(initialLocation = locations.Dehradun) {
  const [location, setLocation] = useState(initialLocation);
  const [data, setData] = useState(demo);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateLocation = useCallback(async (nextLocation) => {
    setLocation(nextLocation);
    // Keep previous weather smoothly without hardcoding static values per city
    setData((currentData) => ({
      ...currentData,
    }));

    // Attempt live backend telemetry sync with graceful fallback
    try {
      const { fetchFullWeather, fetchMultiHazardRisks } = await import("../lib/api");
      const [weatherRes, multiRiskRes] = await Promise.allSettled([
        fetchFullWeather(nextLocation.lat, nextLocation.lon),
        fetchMultiHazardRisks(nextLocation.lat, nextLocation.lon),
      ]);

      let curWeather = null;

      if (weatherRes.status === "fulfilled" && weatherRes.value?.current) {
        const cur = weatherRes.value.current;
        curWeather = cur;
        const rainVal = cur.precipitation_mm ?? cur.rain_mm ?? 0;
        const rainProb = cur.precipitation_probability_pct ?? (rainVal > 0 ? 85 : 20);

        // Generate dynamic alerts based on live meteorological telemetry & IMD bulletins
        const dynamicAlerts = [];

        // 1. Official IMD bulletin if present
        if (cur.imd_warning) {
          const alertLevel = cur.imd_alert_level
            ? cur.imd_alert_level.includes("Red")
              ? "Critical"
              : cur.imd_alert_level.includes("Orange")
              ? "High"
              : cur.imd_alert_level.includes("Yellow")
              ? "Moderate"
              : "Watch"
            : "Watch";
          dynamicAlerts.push({
            level: alertLevel,
            title: `Official IMD Bulletin: ${cur.imd_alert_level || "Active Warning"}`,
            detail: cur.imd_warning,
            time: "Live IMD Feed",
          });
        }

        // 2. Telemetry-triggered alerts
        if (rainVal > 15 || rainProb > 70) {
          dynamicAlerts.push({
            level: rainVal > 30 ? "Critical" : "High",
            title: `Precipitation surge detected`,
            detail: `${rainVal > 0 ? rainVal + " mm recorded" : "High storm probability"} across ${nextLocation.name}. Heavy rain window active.`,
            time: "Next 3 hours",
          });
        }
        if (cur.wind_speed_kmh > 25) {
          dynamicAlerts.push({
            level: "Moderate",
            title: `Elevated wind gusts`,
            detail: `Wind gusts up to ${Math.round(cur.wind_speed_kmh)} km/h expected across valley ridges.`,
            time: "Active",
          });
        }
        if (dynamicAlerts.length === 0) {
          dynamicAlerts.push({
            level: "Watch",
            title: "Road visibility and surface monitoring",
            detail: `Atmospheric moisture at ${cur.humidity_pct ?? 65}%. Mountain corridors clear with nominal runoff.`,
            time: "Next 6 hours",
          });
        }

        const WMO_DESCRIPTIONS = {
          0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
          45: "Foggy", 48: "Depositing rime fog",
          51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
          61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
          71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow",
          77: "Snow grains", 80: "Slight showers", 81: "Moderate showers",
          82: "Violent showers", 85: "Snow showers", 86: "Heavy snow showers",
          95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Severe thunderstorm",
        };

        const conditionText = cur.weather_code !== undefined && WMO_DESCRIPTIONS[cur.weather_code]
          ? WMO_DESCRIPTIONS[cur.weather_code]
          : rainVal > 5
          ? "Rain showers"
          : rainProb > 40
          ? "Chance of rain"
          : "Partly cloudy";

        setData((current) => ({
          ...current,
          weather: {
            ...current.weather,
            temperature: Math.round(cur.temperature_c ?? current.weather.temperature),
            feelsLike: Math.round(cur.feels_like_c ?? (cur.temperature_c ? cur.temperature_c + 1 : current.weather.feelsLike)),
            humidity: cur.humidity_pct ?? current.weather.humidity,
            wind: Math.round(cur.wind_speed_kmh ?? current.weather.wind),
            rainfall: rainProb,
            rainfallAmount: rainVal,
            pressure: Math.round(cur.pressure_hpa ?? current.weather.pressure),
            condition: conditionText,
            weatherCode: cur.weather_code,
            cloudCover: cur.cloud_cover_pct,
          },
          alerts: dynamicAlerts,
        }));
      }

      // Calculate and update all 4 hazards dynamically
      const cur = curWeather;
      const rainVal = cur ? (cur.precipitation_mm ?? cur.rain_mm ?? 0) : 0;
      const rainProb = cur ? (cur.precipitation_probability_pct ?? (rainVal > 0 ? 85 : 20)) : 20;
      const windSpeed = cur ? (cur.wind_speed_kmh ?? 14) : 14;
      const isThunderstorm = cur && [95, 96, 99].includes(cur.weather_code);

      // Dynamic calculation for Extreme Rain based on IMD precipitation thresholds
      const extremeRainScore = Math.min(
        100,
        Math.max(
          4,
          Math.round(
            rainVal > 50
              ? 80 + Math.min(20, (rainVal - 50) * 0.4)
              : rainVal > 20
              ? 55 + (rainVal - 20) * 0.83
              : rainVal > 5
              ? 30 + (rainVal - 5) * 1.6
              : rainProb * 0.28
          )
        )
      );
      const extremeRainLevel =
        extremeRainScore >= 70 ? "High" : extremeRainScore >= 40 ? "Moderate" : "Low";
      const extremeRainDetail =
        rainVal > 20
          ? `Severe precipitation (${rainVal} mm) active`
          : rainVal > 5
          ? `Moderate rainfall (${rainVal} mm recorded)`
          : rainProb > 50
          ? `${rainProb}% precipitation probability window`
          : "Precipitation within safe baseline limits";

      // Dynamic calculation for Storm based on wind speed and convective weather codes
      const stormScore = Math.min(
        100,
        Math.max(
          5,
          Math.round(
            isThunderstorm
              ? Math.max(78, windSpeed * 1.3)
              : windSpeed > 45
              ? 65 + (windSpeed - 45) * 1.0
              : windSpeed > 25
              ? 35 + (windSpeed - 25) * 1.2
              : Math.max(5, windSpeed * 0.75)
          )
        )
      );
      const stormLevel =
        stormScore >= 70 ? "High" : stormScore >= 40 ? "Moderate" : "Low";
      const stormDetail = isThunderstorm
        ? "Thunderstorm & electrical activity detected"
        : windSpeed > 30
        ? `High wind gusts up to ${Math.round(windSpeed)} km/h`
        : "Nominal wind & convective atmospheric signals";

      let floodAssessment = null;
      let landslideAssessment = null;

      if (multiRiskRes.status === "fulfilled" && Array.isArray(multiRiskRes.value)) {
        floodAssessment = multiRiskRes.value.find((a) => a.hazard_type === "flood");
        landslideAssessment = multiRiskRes.value.find((a) => a.hazard_type === "landslide");
      }

      setData((current) => {
        const updatedRisks = current.risks.map((item) => {
          if (item.name === "Landslide" && landslideAssessment) {
            return {
              ...item,
              score: Math.min(100, Math.max(2, Math.round(landslideAssessment.probability * 100))),
              level: landslideAssessment.severity
                ? landslideAssessment.severity.charAt(0).toUpperCase() + landslideAssessment.severity.slice(1)
                : item.level,
              detail: landslideAssessment.advisory || item.detail,
            };
          }
          if (item.name === "Flood" && floodAssessment) {
            return {
              ...item,
              score: Math.min(100, Math.max(2, Math.round(floodAssessment.probability * 100))),
              level: floodAssessment.severity
                ? floodAssessment.severity.charAt(0).toUpperCase() + floodAssessment.severity.slice(1)
                : item.level,
              detail: floodAssessment.advisory || item.detail,
            };
          }
          if (item.name === "Extreme rain") {
            return {
              ...item,
              score: extremeRainScore,
              level: extremeRainLevel,
              detail: extremeRainDetail,
            };
          }
          if (item.name === "Storm") {
            return {
              ...item,
              score: stormScore,
              level: stormLevel,
              detail: stormDetail,
            };
          }
          return item;
        });
        return { ...current, risks: updatedRisks };
      });
    } catch {
      // Retain fallback values on network disruption
    }
  }, []);

  // Fetch initial telemetry on startup
  useEffect(() => {
    let active = true;
    const init = async () => {
      if (active) {
        await updateLocation(initialLocation);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [updateLocation, initialLocation]);

  const useCurrentLocation = useCallback(async () => {
    setGpsLoading(true);
    setError(null);
    try {
      const coords = await getGPSLocation();
      const cityName = await reverseGeocode(coords.latitude, coords.longitude);
      updateLocation({
        name: cityName,
        region: "India",
        lat: coords.latitude,
        lon: coords.longitude,
      });
    } catch (err) {
      setError(err);
      alert(
        "Location access was unavailable. Please allow browser location permission and try again."
      );
    } finally {
      setGpsLoading(false);
    }
  }, [updateLocation]);

  return {
    location,
    setLocation,
    updateLocation,
    useCurrentLocation,
    gpsLoading,
    data,
    setData,
    error,
  };
}
