"""
Weather Service — Open-Meteo API integration with Redis caching.
Fetches, normalizes, and caches weather data from Open-Meteo.
"""

import httpx
import json
import re
from datetime import datetime, timezone, timedelta
from typing import Optional

UTTARAKHAND_DISTRICT_COORDS = {
    "Dehradun": (30.3165, 78.0322),
    "Haridwar": (29.9457, 78.1642),
    "Tehri Garhwal": (30.3930, 78.4810),
    "Uttarkashi": (30.7268, 78.4354),
    "Chamoli": (30.4025, 79.3301),
    "Rudraprayag": (30.2840, 78.9800),
    "Pauri Garhwal": (30.1470, 78.7760),
    "Pithoragarh": (29.5826, 80.2181),
    "Bageshwar": (29.8380, 79.7710),
    "Almora": (29.5971, 79.6591),
    "Nainital": (29.3919, 79.4542),
    "Champawat": (29.3319, 80.0910),
    "Udham Singh Nagar": (28.9800, 79.4060),
}

from server.core.config import settings
from server.core.redis_client import get_redis
from server.models.schemas import (
    NormalizedWeather,
    HourlyForecastItem,
    WeatherResponse,
    GeoPoint,
)


# WMO Weather Codes → descriptions
WMO_CODES = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Foggy", 48: "Depositing rime fog",
    51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
    61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
    71: "Slight snowfall", 73: "Moderate snowfall", 75: "Heavy snowfall",
    77: "Snow grains", 80: "Slight rain showers", 81: "Moderate rain showers",
    82: "Violent rain showers", 85: "Slight snow showers", 86: "Heavy snow showers",
    95: "Thunderstorm", 96: "Thunderstorm with slight hail", 99: "Thunderstorm with heavy hail",
}

# Cache TTLs (seconds)
CACHE_TTL_CURRENT = 900       # 15 minutes
CACHE_TTL_HOURLY = 3600       # 1 hour
CACHE_TTL_FULL = 900          # 15 minutes (matches current)


class WeatherService:
    """Fetches and normalizes weather data from Open-Meteo."""

    def __init__(self):
        self.base_url = settings.open_meteo_base_url
        self.flood_url = "https://flood-api.open-meteo.com/v1/flood"
        self.client = httpx.AsyncClient(timeout=15.0)

    def find_district_name(self, lat: float, lon: float) -> str:
        """Find the nearest Uttarakhand district to lat/lon coordinates."""
        min_dist = float("inf")
        closest = "Dehradun"
        for name, (d_lat, d_lon) in UTTARAKHAND_DISTRICT_COORDS.items():
            dist = (lat - d_lat) ** 2 + (lon - d_lon) ** 2
            if dist < min_dist:
                min_dist = dist
                closest = name
        return closest

    async def get_imd_district_warnings(self) -> dict[str, dict]:
        """
        Fetch official real-time district warnings directly from the IMD website (mausam.imd.gov.in).
        Cached in Redis/memory for 15 minutes.
        """
        cache_key = "weather:imd_warnings:uttarakhand"
        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            return json.loads(cached)

        try:
            resp = await self.client.get(
                "https://mausam.imd.gov.in/responsive/districtWiseWarning.php",
                timeout=12.0
            )
            if resp.status_code == 200:
                pattern = r'\{\s*"title"\s*:\s*"([^"]+)",\s*"id"\s*:\s*"(\d+)",\s*"color"\s*:\s*"([^"]+)",\s*"balloonText"\s*:\s*"([^"]+)"\s*\}'
                matches = re.findall(pattern, resp.text)
                uk_names = {
                    "ALMORA": "Almora",
                    "BAGESHWAR": "Bageshwar",
                    "CHAMOLI": "Chamoli",
                    "CHAMPAWAT": "Champawat",
                    "DEHRADUN": "Dehradun",
                    "HARIDWAR": "Haridwar",
                    "NAINITAL": "Nainital",
                    "PAURI GARHWAL": "Pauri Garhwal",
                    "PITHORAGARH": "Pithoragarh",
                    "RUDRAPRAYAG": "Rudraprayag",
                    "TEHRI GARHWAL": "Tehri Garhwal",
                    "UDHAM SINGH NAGAR": "Udham Singh Nagar",
                    "UTTARKASHI": "Uttarkashi",
                }
                color_map = {
                    "#FF0000": "Red Warning (Take Action)",
                    "#FFA500": "Orange Alert (Be Prepared)",
                    "#FFFF00": "Yellow Alert (Be Aware)",
                    "#008000": "Green (No Warning)",
                }

                warnings = {}
                for title, did, color, balloon in matches:
                    clean_title = title.strip().upper()
                    matched_district = None
                    for uk_key, standard_name in uk_names.items():
                        if uk_key in clean_title:
                            matched_district = standard_name
                            break
                    if matched_district:
                        clean_balloon = re.sub(r'<[^>]+>', ' ', balloon).strip()
                        hazard_text = clean_balloon
                        if ":" in clean_balloon:
                            parts = clean_balloon.split(":", 2)
                            if len(parts) >= 2:
                                hazard_text = parts[1].replace("Updated on", "").strip()

                        warnings[matched_district] = {
                            "district": matched_district,
                            "imd_id": did,
                            "color_hex": color,
                            "warning_level": color_map.get(color.upper(), "Warning"),
                            "bulletin": clean_balloon,
                            "hazard_summary": hazard_text,
                            "source": "IMD (India Meteorological Department)",
                            "updated_at": datetime.now(timezone.utc).isoformat(),
                        }

                if warnings:
                    await redis.set(cache_key, json.dumps(warnings), ex=900)
                    return warnings
        except Exception as e:
            print(f"[WeatherService] IMD fetch warning error: {e}")

        return {}

    async def get_current_weather(self, lat: float, lon: float) -> NormalizedWeather:
        """Get current weather, enriched with IMD live warning, cached in Redis."""
        cache_key = f"weather:current:{lat:.2f}:{lon:.2f}"

        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            data = json.loads(cached)
            data["cached"] = True
            return NormalizedWeather(**data)

        # Fetch from Open-Meteo
        params = {
            "latitude": lat,
            "longitude": lon,
            "current": ",".join([
                "temperature_2m", "relative_humidity_2m", "apparent_temperature",
                "precipitation", "rain", "weather_code", "cloud_cover",
                "pressure_msl", "surface_pressure", "wind_speed_10m",
                "wind_direction_10m", "wind_gusts_10m",
            ]),
            "timezone": "auto",
        }

        resp = await self.client.get(f"{self.base_url}/forecast", params=params)
        resp.raise_for_status()
        data = resp.json()

        current = data["current"]
        now = datetime.now(timezone.utc)
        district_name = self.find_district_name(lat, lon)

        # Look up real-time IMD warning for this district
        imd_warnings = await self.get_imd_district_warnings()
        dist_warning = imd_warnings.get(district_name)
        imd_warning_text = dist_warning["hazard_summary"] if dist_warning else None
        imd_alert = dist_warning["warning_level"] if dist_warning else None

        normalized = NormalizedWeather(
            location=GeoPoint(latitude=lat, longitude=lon),
            location_name=district_name,
            timestamp=now,
            valid_from=now,
            valid_to=now + timedelta(minutes=15),
            source="IMD & Open-Meteo",
            model=None,
            temperature_c=current["temperature_2m"],
            feels_like_c=current["apparent_temperature"],
            humidity_pct=current["relative_humidity_2m"],
            pressure_hpa=current.get("pressure_msl", current.get("surface_pressure", 1013)),
            wind_speed_kmh=current["wind_speed_10m"],
            wind_direction_deg=current["wind_direction_10m"],
            wind_gust_kmh=current.get("wind_gusts_10m"),
            precipitation_mm=current.get("precipitation", 0),
            precipitation_probability_pct=0,  # Not available in current
            cloud_cover_pct=current.get("cloud_cover", 0),
            weather_code=current.get("weather_code"),
            data_age_seconds=0,
            source_reliability=0.92,
            imd_warning=imd_warning_text,
            imd_alert_level=imd_alert,
        )

        # Cache
        await redis.set(cache_key, normalized.model_dump_json(), ex=CACHE_TTL_CURRENT)

        return normalized

    async def get_hourly_forecast(
        self, lat: float, lon: float, hours: int = 48
    ) -> list[HourlyForecastItem]:
        """Get hourly forecast, cached in Redis."""
        cache_key = f"weather:hourly:{lat:.2f}:{lon:.2f}:{hours}"

        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            items = json.loads(cached)
            return [HourlyForecastItem(**item) for item in items]

        params = {
            "latitude": lat,
            "longitude": lon,
            "hourly": ",".join([
                "temperature_2m", "apparent_temperature", "relative_humidity_2m",
                "precipitation", "precipitation_probability", "weather_code",
                "wind_speed_10m", "wind_direction_10m", "cloud_cover",
            ]),
            "forecast_hours": hours,
            "timezone": "auto",
        }

        resp = await self.client.get(f"{self.base_url}/forecast", params=params)
        resp.raise_for_status()
        data = resp.json()

        hourly = data["hourly"]
        items = []
        for i in range(len(hourly["time"])):
            items.append(HourlyForecastItem(
                time=datetime.fromisoformat(hourly["time"][i]),
                temperature_c=hourly["temperature_2m"][i],
                feels_like_c=hourly["apparent_temperature"][i],
                humidity_pct=hourly["relative_humidity_2m"][i],
                precipitation_mm=hourly["precipitation"][i] or 0,
                precipitation_probability_pct=hourly["precipitation_probability"][i] or 0,
                wind_speed_kmh=hourly["wind_speed_10m"][i],
                wind_direction_deg=hourly["wind_direction_10m"][i],
                weather_code=hourly["weather_code"][i] or 0,
                cloud_cover_pct=hourly["cloud_cover"][i] or 0,
            ))

        # Cache
        await redis.set(
            cache_key,
            json.dumps([item.model_dump(mode="json") for item in items]),
            ex=CACHE_TTL_HOURLY,
        )

        return items

    async def get_extended_data(self, lat: float, lon: float) -> dict:
        """Get extended weather data for risk assessment (soil moisture, etc.)."""
        cache_key = f"weather:extended:{lat:.2f}:{lon:.2f}"

        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            return json.loads(cached)

        params = {
            "latitude": lat,
            "longitude": lon,
            "hourly": ",".join([
                "precipitation", "rain", "soil_moisture_0_to_7cm",
                "soil_moisture_7_to_28cm",
            ]),
            "forecast_hours": 24,
            "past_hours": 24,
            "timezone": "auto",
        }

        resp = await self.client.get(f"{self.base_url}/forecast", params=params)
        resp.raise_for_status()
        data = resp.json()

        hourly = data["hourly"]

        # Calculate 24h accumulated precipitation (past 24 hours)
        precip_values = [v or 0 for v in hourly["precipitation"]]
        past_24h_count = min(24, len(precip_values))
        precip_24h = sum(precip_values[:past_24h_count])

        # Latest soil moisture
        soil_moisture_vals = [v for v in hourly.get("soil_moisture_0_to_7cm", []) if v is not None]
        soil_moisture = soil_moisture_vals[-1] if soil_moisture_vals else None

        # Calculate max 1h precipitation in last 24 hours
        max_precip_1h = max(precip_values[:past_24h_count]) if precip_values else 0

        result = {
            "precipitation_mm_24h": precip_24h,
            "precipitation_mm_1h_max": max_precip_1h,
            "soil_moisture_m3": soil_moisture,
            "precip_values_hourly": precip_values[:past_24h_count],
        }

        await redis.set(cache_key, json.dumps(result), ex=CACHE_TTL_CURRENT)
        return result

    async def get_flood_data(self, lat: float, lon: float) -> Optional[dict]:
        """Get river discharge forecast from Open-Meteo Flood API."""
        cache_key = f"weather:flood:{lat:.2f}:{lon:.2f}"

        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            return json.loads(cached)

        try:
            params = {
                "latitude": lat,
                "longitude": lon,
                "daily": "river_discharge",
                "forecast_days": 7,
            }
            resp = await self.client.get(self.flood_url, params=params)
            resp.raise_for_status()
            data = resp.json()

            daily = data.get("daily", {})
            discharge_values = [v for v in daily.get("river_discharge", []) if v is not None]

            if not discharge_values:
                return None

            result = {
                "current_discharge_m3s": discharge_values[0] if discharge_values else None,
                "max_forecast_discharge_m3s": max(discharge_values) if discharge_values else None,
                "discharge_values": discharge_values,
            }

            await redis.set(cache_key, json.dumps(result), ex=CACHE_TTL_HOURLY)
            return result
        except Exception:
            # Flood API may not have data for all locations
            return None

    async def get_full_weather(self, lat: float, lon: float) -> WeatherResponse:
        """Get combined current + hourly weather."""
        current = await self.get_current_weather(lat, lon)
        hourly = await self.get_hourly_forecast(lat, lon, 48)

        return WeatherResponse(
            current=current,
            hourly_forecast=hourly,
            location_name=current.location_name,
            data_source="IMD & Open-Meteo",
        )

    def get_weather_description(self, code: int) -> str:
        """Convert WMO weather code to description."""
        return WMO_CODES.get(code, "Unknown")


# Singleton
weather_service = WeatherService()
