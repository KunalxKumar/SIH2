"""
Risk assessment API endpoints.
"""

from fastapi import APIRouter, Query, HTTPException
from server.models.schemas import HazardType, UserProfile
from server.services.risk_engine import risk_engine
from server.services.gis_service import gis_service
from server.services.weather_service import weather_service

router = APIRouter()


@router.get("/assess")
async def assess_risk(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hazard: HazardType = Query(HazardType.FLOOD, description="Hazard type"),
):
    """Assess risk for a specific hazard at a location."""
    result = await risk_engine.assess_risk(lat, lon, hazard)
    return result


@router.get("/assess/all")
async def assess_all_risks(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
):
    """Assess all primary hazard types at a location."""
    results = await risk_engine.assess_all_hazards(lat, lon)
    return results


@router.get("/advisory")
async def get_advisory(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
    hazard: HazardType = Query(HazardType.FLOOD),
    profile: UserProfile = Query(UserProfile.GENERAL),
):
    """Get contextual advisory for a user profile."""
    result = await risk_engine.get_advisory(lat, lon, hazard, profile)
    return result


@router.get("/corridors")
async def list_corridors():
    """List all configured transit and pilgrimage highway corridors."""
    return gis_service.get_corridors_list()


@router.get("/corridor/{corridor_id}")
async def get_corridor_assessment(
    corridor_id: str,
    simulate: bool = Query(False, description="Simulate cloudburst/landslide surge scenario"),
):
    """SafeRoute AI — Dynamic transit corridor resilience evaluation."""
    assessment = await risk_engine.assess_corridor(corridor_id, simulate_scenario=simulate)
    if not assessment:
        raise HTTPException(status_code=404, detail=f"Corridor '{corridor_id}' not found")
    return assessment


@router.get("/location/resolve")
async def resolve_location(
    lat: float = Query(..., description="Latitude"),
    lon: float = Query(..., description="Longitude"),
):
    """Dynamically resolve coordinates to city, district, state, and physical elevation."""
    resolved = await weather_service.resolve_location(lat, lon)
    return resolved


@router.get("/location/search")
async def search_locations(
    query: str = Query(..., min_length=1, description="Location search query"),
    limit: int = Query(8, ge=1, le=20, description="Max results"),
):
    """Search any city, town, hill station, pilgrim shrine, or district across India and globally."""
    return await weather_service.search_locations(query, limit=limit)


