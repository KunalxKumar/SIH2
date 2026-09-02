/**
 * Location services using OpenStreetMap Nominatim and HTML5 Geolocation.
 */

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

export async function searchLocations(query) {
  const response = await fetch(
    `${NOMINATIM_BASE}/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(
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

export async function getGPSLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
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
  try {
    const response = await fetch(
      `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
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
