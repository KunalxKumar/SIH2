"""
Risk map API — GeoJSON endpoints for map overlays.
"""

from fastapi import APIRouter, Query
from server.models.schemas import HazardType
from server.services.risk_engine import risk_engine

router = APIRouter()


@router.get("/geojson")
async def get_risk_map_geojson(
    hazard: str = Query("all", description="Hazard type or 'all'"),
    simulate: bool = Query(False, description="Simulate active monsoon surge scenario"),
):
    """Get GeoJSON FeatureCollection of active risk zones."""
    result = await risk_engine.get_risk_map_geojson(hazard, simulate_scenario=simulate)
    return result
