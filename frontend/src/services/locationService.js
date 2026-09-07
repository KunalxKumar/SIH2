/**
 * Location services with multi-tier fallback:
 * 1. Backend FastAPI /weather/location/search
 * 2. Open-Meteo Geocoding API (fast, free, unlimited)
 * 3. OpenStreetMap Nominatim
 */

import { searchLocations as apiSearchLocations, resolveLocation } from "../lib/api";

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

export async function searchLocations(query) {
  if (!query || query.trim().length < 2) return [];

  const trimmed = query.trim();

  // Tier 1: Try backend geocoding endpoint
  try {
    const backendResults = await apiSearchLocations(trimmed);
    if (Array.isArray(backendResults) && backendResults.length > 0) {
      return backendResults.map((item) => {
        const parts = [item.district, item.state, item.country].filter(Boolean);
        const regionStr = parts.slice(0, 2).join(", ") || "India";
        return {
          name: item.name,
          region: regionStr,
          lat: Number(item.latitude),
          lon: Number(item.longitude),
          displayName: `${item.name}, ${parts.join(", ")}`,
        };
      });
    }
  } catch (err) {
    console.warn("[locationService] Backend search notice, using tier 2 fallback:", err);
  }

  // Tier 2: Open-Meteo Geocoding API (blazing fast, no rate limits, free)
  try {
    const omRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=5&language=en&format=json`
    );
    if (omRes.ok) {
      const omData = await omRes.json();
      if (omData?.results && omData.results.length > 0) {
        return omData.results.map((item) => {
          const parts = [item.admin1, item.country].filter(Boolean);
          return {
            name: item.name,
            region: parts.join(", ") || "India",
            lat: Number(item.latitude),
            lon: Number(item.longitude),
            displayName: `${item.name}, ${parts.join(", ")}`,
          };
        });
      }
    }
  } catch (err) {
    console.warn("[locationService] Open-Meteo geocoding fallback notice:", err);
  }

  // Tier 3: Nominatim with headers
  try {
    const response = await fetch(
      `${NOMINATIM_BASE}/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(
        trimmed
      )}`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (response.ok) {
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
  } catch (err) {
    console.warn("[locationService] Nominatim fallback notice:", err);
  }

  return [];
}

export async function getGPSLocation() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser"));
      return;
    }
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

export async function reverseGeocode(lat, lon) {
  // Tier 1: Try backend resolve endpoint
  try {
    const resolved = await resolveLocation(lat, lon);
    if (resolved && resolved.name && resolved.name !== "Selected Point") {
      return resolved.district ? `${resolved.name}, ${resolved.district}` : resolved.name;
    }
  } catch {}

  // Tier 2: Nominatim
  try {
    const response = await fetch(
      `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lon}`,
      {
        headers: { Accept: "application/json" },
      }
    );
    if (!response.ok) return "Current location";
    const data = await response.json();
    return (
      data.name ||
      data.address?.city ||
      data.address?.town ||
      data.address?.village ||
      data.address?.county ||
      "Current location"
    );
  } catch {
    return "Current location";
  }
}
