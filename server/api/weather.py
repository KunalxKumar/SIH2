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
    return {"source": "IMD (India Meteorological Department)", "warnings": warnings}

