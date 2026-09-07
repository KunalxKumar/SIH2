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
from server.services.gis_service import gis_service, AUTHENTIC_DISTRICTS, PAN_INDIA_GAZETTEER
from server.models.schemas import (
    NormalizedWeather,
    HourlyForecastItem,
    WeatherResponse,
    GeoPoint,
    LocationSearchResult,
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
    """Fetches and normalizes weather data from Open-Meteo with Pan-India resolution."""

    def __init__(self):
        self.base_url = settings.open_meteo_base_url
        self.flood_url = "https://flood-api.open-meteo.com/v1/flood"
        self._client: Optional[httpx.AsyncClient] = None
        self._client_loop = None

    @property
    def client(self) -> httpx.AsyncClient:
        import asyncio
        try:
            current_loop = asyncio.get_running_loop()
        except RuntimeError:
            current_loop = None

        if self._client is None or self._client.is_closed or self._client_loop != current_loop:
            self._client = httpx.AsyncClient(timeout=15.0)
            self._client_loop = current_loop
        return self._client

    def find_district_name(self, lat: float, lon: float) -> str:
        """Find the district or city name for coordinates using GIS service."""
        # 1. Authentic point-in-polygon check
        gis_match = gis_service.find_district_by_coordinates(lat, lon)
        if gis_match:
            return gis_match["district"]

        # 2. Pan-India Gazetteer lookup
        closest = gis_service.find_closest_pan_india_location(lat, lon)
        return closest["name"]

    async def resolve_location(self, lat: float, lon: float) -> dict:
        """
        Dynamically resolve coordinate to city, district, state, and elevation.
        Uses Open-Meteo reverse geocoding with GIS fallback, cached in Redis.
        """
        cache_key = f"location:resolve:{lat:.3f}:{lon:.3f}"
        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            try:
                return json.loads(cached)
            except Exception:
                pass

        # 1. Try Open-Meteo reverse geocoding API
        try:
            resp = await self.client.get(
                "https://geocoding-api.open-meteo.com/v1/reverse",
                params={"latitude": lat, "longitude": lon, "count": 1, "language": "en"}
            )
            if resp.status_code == 200:
                data = resp.json()
                results = data.get("results", [])
                if results and len(results) > 0:
                    r = results[0]
                    resolved = {
                        "name": r.get("name") or self.find_district_name(lat, lon),
                        "district": r.get("admin2") or r.get("name") or self.find_district_name(lat, lon),
                        "state": r.get("admin1") or "India",
                        "country": r.get("country") or "India",
                        "latitude": r.get("latitude", lat),
                        "longitude": r.get("longitude", lon),
                        "elevation_m": r.get("elevation", 500),
                    }
                    await redis.set(cache_key, json.dumps(resolved), ex=86400)
                    return resolved
        except Exception as e:
            print(f"[WeatherService] Reverse geocode notice: {e}")

        # 2. Fallback to GIS Service
        gis_match = gis_service.find_district_by_coordinates(lat, lon)
        if gis_match:
            resolved = {
                "name": gis_match["district"],
                "district": gis_match["district"],
                "state": gis_match.get("state", "Uttarakhand"),
                "country": "India",
                "latitude": lat,
                "longitude": lon,
                "elevation_m": gis_match.get("elevation_m", 1000),
            }
        else:
            closest = gis_service.find_closest_pan_india_location(lat, lon)
            resolved = {
                "name": closest["name"],
                "district": closest["district"],
                "state": closest["state"],
                "country": "India",
                "latitude": lat,
                "longitude": lon,
                "elevation_m": closest.get("elevation_m", 500),
            }

        await redis.set(cache_key, json.dumps(resolved), ex=86400)
        return resolved

    async def search_locations(self, query: str, limit: int = 8) -> list[dict]:
        """
        Search any city, town, hill station, pilgrim shrine, or district across India and globally.
        Uses local authoritative gazetteer + Open-Meteo Geocoding API with Redis caching.
        """
        clean_q = query.strip().lower()
        if not clean_q:
            return []

        cache_key = f"location:search:{clean_q}:{limit}"
        redis = await get_redis()
        if redis:
            cached = await redis.get(cache_key)
            if cached:
                try:
                    return json.loads(cached)
                except Exception:
                    pass

        results = []
        seen_coords = set()

        # 1. Check local Uttarakhand authentic districts and gazetteer first for instantaneous matching
        for dist_name, dist_info in AUTHENTIC_DISTRICTS.items():
            if clean_q in dist_name.lower() or dist_name.lower() in clean_q:
                coord_key = (round(dist_info["lat"], 2), round(dist_info["lon"], 2))
                seen_coords.add(coord_key)
                results.append({
                    "name": dist_name,
                    "district": dist_name,
                    "state": dist_info.get("state", "Uttarakhand"),
                    "country": "India",
                    "latitude": dist_info["lat"],
                    "longitude": dist_info["lon"],
                    "elevation_m": dist_info.get("elevation_m", 1000),
                })

        for item in PAN_INDIA_GAZETTEER:
            if clean_q in item["name"].lower() or clean_q in item.get("district", "").lower():
                coord_key = (round(item["lat"], 2), round(item["lon"], 2))
                if coord_key not in seen_coords:
                    seen_coords.add(coord_key)
                    results.append({
                        "name": item["name"],
                        "district": item.get("district", item["name"]),
                        "state": item.get("state", "India"),
                        "country": "India",
                        "latitude": item["lat"],
                        "longitude": item["lon"],
                        "elevation_m": item.get("elevation_m", 500),
                    })

        # 2. Query Open-Meteo geocoding search API
        try:
            resp = await self.client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": clean_q, "count": limit, "language": "en", "format": "json"}
            )
            if resp.status_code == 200:
                data = resp.json()
                for r in data.get("results", []):
                    lat = float(r.get("latitude"))
                    lon = float(r.get("longitude"))
                    coord_key = (round(lat, 2), round(lon, 2))
                    if coord_key not in seen_coords:
                        seen_coords.add(coord_key)
                        results.append({
                            "name": r.get("name"),
                            "district": r.get("admin2") or r.get("name"),
                            "state": r.get("admin1") or r.get("country", "India"),
                            "country": r.get("country", "India"),
                            "latitude": lat,
                            "longitude": lon,
                            "elevation_m": r.get("elevation"),
                        })
        except Exception as e:
            print(f"[WeatherService] Geocoding search notice: {e}")

        final_results = results[:limit]
        if redis and final_results:
            await redis.set(cache_key, json.dumps(final_results), ex=86400)
        return final_results

    async def get_imd_district_warnings(self) -> dict[str, dict]:
        """
        Fetch official real-time district warnings for ALL ~750 Indian districts
        directly from the IMD website (mausam.imd.gov.in).
        Cached in Redis for 15 minutes.
        """
        cache_key = "weather:imd_warnings:national"
        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            try:
                return json.loads(cached)
            except Exception:
                pass

        try:
            resp = await self.client.get(
                "https://mausam.imd.gov.in/responsive/districtWiseWarning.php",
                timeout=12.0
            )
            if resp.status_code == 200:
                pattern = r'\{\s*"title"\s*:\s*"([^"]+)",\s*"id"\s*:\s*"(\d+)",\s*"color"\s*:\s*"([^"]+)",\s*"balloonText"\s*:\s*"([^"]+)"\s*\}'
                matches = re.findall(pattern, resp.text)

                color_map = {
                    "#FF0000": "Red Warning (Take Action)",
                    "#FFA500": "Orange Alert (Be Prepared)",
                    "#FFFF00": "Yellow Alert (Be Aware)",
                    "#008000": "Green (No Warning)",
                }

                warnings = {}
                for title, did, color, balloon in matches:
                    clean_district = title.strip().title()
                    clean_balloon = re.sub(r'<[^>]+>', ' ', balloon).strip()
                    hazard_text = clean_balloon
                    if ":" in clean_balloon:
                        parts = clean_balloon.split(":", 2)
                        if len(parts) >= 2:
                            hazard_text = parts[1].replace("Updated on", "").strip()

                    warning_entry = {
                        "district": clean_district,
                        "imd_id": did,
                        "color_hex": color,
                        "warning_level": color_map.get(color.upper(), "Warning"),
                        "bulletin": clean_balloon,
                        "hazard_summary": hazard_text,
                        "source": "IMD (India Meteorological Department)",
                        "updated_at": datetime.now(timezone.utc).isoformat(),
                    }

                    # Index by standard name and upper for flexible matching
                    warnings[clean_district] = warning_entry
                    warnings[title.strip().upper()] = warning_entry

                if warnings:
                    await redis.set(cache_key, json.dumps(warnings), ex=900)
                    return warnings
        except Exception as e:
            print(f"[WeatherService] IMD national fetch warning error: {e}")

        return {}

    async def get_current_weather(self, lat: float, lon: float) -> NormalizedWeather:
        """Get current weather, enriched with IMD live warning and dynamic data age."""
        cache_key = f"weather:current:{lat:.2f}:{lon:.2f}"

        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            data = json.loads(cached)
            data["cached"] = True
            return NormalizedWeather(**data)

        # Fetch from Open-Meteo including current hour precipitation probability
        params = {
            "latitude": lat,
            "longitude": lon,
            "current": ",".join([
                "temperature_2m", "relative_humidity_2m", "apparent_temperature",
                "precipitation", "rain", "weather_code", "cloud_cover",
                "pressure_msl", "surface_pressure", "wind_speed_10m",
                "wind_direction_10m", "wind_gusts_10m",
            ]),
            "hourly": "precipitation_probability",
            "forecast_hours": 1,
            "timezone": "auto",
        }

        resp = await self.client.get(f"{self.base_url}/forecast", params=params)
        resp.raise_for_status()
        data = resp.json()

        current = data["current"]
        now = datetime.now(timezone.utc)
        district_name = self.find_district_name(lat, lon)

        # Calculate actual data age from observation timestamp
        data_age_seconds = 0
        current_time_str = current.get("time")
        if current_time_str:
            try:
                obs_dt = datetime.fromisoformat(current_time_str)
                if obs_dt.tzinfo is None:
                    obs_dt = obs_dt.replace(tzinfo=timezone.utc)
                data_age_seconds = max(0, int((now - obs_dt).total_seconds()))
            except Exception:
                data_age_seconds = 0

        # Dynamic precipitation probability from hourly forecast
        precip_prob = 0.0
        hourly_probs = data.get("hourly", {}).get("precipitation_probability", [])
        if hourly_probs and len(hourly_probs) > 0 and hourly_probs[0] is not None:
            precip_prob = float(hourly_probs[0])

        # Look up real-time IMD warning for this district (case-insensitive)
        imd_warnings = await self.get_imd_district_warnings()
        dist_warning = imd_warnings.get(district_name) or imd_warnings.get(district_name.upper())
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
            precipitation_probability_pct=precip_prob,
            cloud_cover_pct=current.get("cloud_cover", 0),
            weather_code=current.get("weather_code"),
            data_age_seconds=data_age_seconds,
            source_reliability=0.94 if dist_warning else 0.90,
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

        # Calculate 24h antecedent precipitation (past 24h) and 24h forecasted precipitation (next 24h)
        precip_values = [v or 0 for v in hourly["precipitation"]]
        past_24h_count = min(24, len(precip_values))
        precip_24h = sum(precip_values[:past_24h_count])
        precip_forecast_24h = sum(precip_values[past_24h_count:]) if len(precip_values) > past_24h_count else 0.0

        # Latest soil moisture
        soil_moisture_vals = [v for v in hourly.get("soil_moisture_0_to_7cm", []) if v is not None]
        soil_moisture = soil_moisture_vals[-1] if soil_moisture_vals else None

        # Calculate max 1h precipitation in last 24 hours
        max_precip_1h = max(precip_values[:past_24h_count]) if precip_values else 0

        result = {
            "precipitation_mm_24h": round(precip_24h, 2),
            "precipitation_mm_forecast_24h": round(precip_forecast_24h, 2),
            "precipitation_mm_1h_max": round(max_precip_1h, 2),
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
