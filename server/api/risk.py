"""
Risk assessment API endpoints.
"""

from fastapi import APIRouter, Query
from server.models.schemas import HazardType, UserProfile
from server.services.risk_engine import risk_engine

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
    """Assess all hazard types at a location."""
    results = []
    for hazard in [HazardType.FLOOD, HazardType.LANDSLIDE]:
        result = await risk_engine.assess_risk(lat, lon, hazard)
        results.append(result)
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
