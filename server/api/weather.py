"""
Weather API endpoints.
"""

from fastapi import APIRouter, Query
from server.services.weather_service import weather_service

router = APIRouter()


@router.get("/current")
async def get_current_weather(
    lat: float = Query(..., description="Latitude", ge=-90, le=90),
    lon: float = Query(..., description="Longitude", ge=-180, le=180),
):
    """Get current weather conditions for a location."""
    result = await weather_service.get_current_weather(lat, lon)
    return result


@router.get("/forecast")
async def get_forecast(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hours: int = Query(48, description="Forecast hours", ge=1, le=168),
):
    """Get hourly weather forecast."""
    result = await weather_service.get_hourly_forecast(lat, lon, hours)
    return result


@router.get("/full")
async def get_full_weather(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
):
    """Get full weather response (current + hourly forecast)."""
    result = await weather_service.get_full_weather(lat, lon)
    return result


@router.get("/imd-warnings")
async def get_imd_warnings():
    """Get official real-time district warnings directly from the IMD website."""
    warnings = await weather_service.get_imd_district_warnings()
    # Filter out redundant uppercase aliases so clients receive clean single entries
    cleaned_warnings = {}
    for k, v in warnings.items():
        if isinstance(v, dict):
            # Prefer clean district name or station ID as key
            d_name = v.get("district", k)
            if d_name not in cleaned_warnings:
                cleaned_warnings[d_name] = v
        elif k not in cleaned_warnings:
            cleaned_warnings[k] = v
    return {"source": "IMD (India Meteorological Department)", "warnings": cleaned_warnings}


@router.get("/location/search")
async def search_locations(
    query: str = Query(..., min_length=1, description="Location search query"),
    limit: int = Query(8, ge=1, le=20, description="Max results"),
):
    """Search any city, town, hill station, pilgrim shrine, or district across India and globally."""
    return await weather_service.search_locations(query, limit=limit)

