"""
Shared Pydantic models for the WeatherGPT API.
All weather data from any source is normalized to these schemas.
"""

from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum
from typing import Optional


# ──────────────────────────────────────────────
# Enums
# ──────────────────────────────────────────────

class HazardType(str, Enum):
    FLOOD = "flood"
    LANDSLIDE = "landslide"
    CYCLONE = "cyclone"
    HEATWAVE = "heatwave"
    COLD_WAVE = "cold_wave"
    THUNDERSTORM = "thunderstorm"
    AIR_QUALITY = "air_quality"


class Severity(str, Enum):
    INFO = "info"
    WATCH = "watch"
    WARNING = "warning"
    CRITICAL = "critical"


class Confidence(str, Enum):
    VERY_LOW = "very_low"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    VERY_HIGH = "very_high"


class UserProfile(str, Enum):
    GENERAL = "general"
    FARMER = "farmer"
    AUTHORITY = "authority"
    TRAVELER = "traveler"


# ──────────────────────────────────────────────
# Geo
# ──────────────────────────────────────────────

class GeoPoint(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


# ──────────────────────────────────────────────
# Normalized Weather (canonical schema)
# ──────────────────────────────────────────────

class NormalizedWeather(BaseModel):
    """All weather data, regardless of source, is normalized to this schema."""

    # Identity
    location: GeoPoint
    location_name: str = ""
    timestamp: datetime
    valid_from: datetime
    valid_to: datetime
    source: str  # "open-meteo" | "imd"
    model: Optional[str] = None

    # Core parameters (SI units)
    temperature_c: float
    feels_like_c: float
    humidity_pct: float
    pressure_hpa: float
    wind_speed_kmh: float
    wind_direction_deg: float
    wind_gust_kmh: Optional[float] = None
    precipitation_mm: float
    precipitation_probability_pct: float
    cloud_cover_pct: float
    visibility_m: Optional[float] = None
    uv_index: Optional[float] = None
    weather_code: Optional[int] = None

    # Extended (nullable)
    soil_moisture_m3: Optional[float] = None
    river_discharge_m3s: Optional[float] = None
    aqi: Optional[int] = None
    pm25: Optional[float] = None

    # Confidence metadata
    data_age_seconds: int = 0
    source_reliability: float = 0.85
    imd_warning: Optional[str] = None
    imd_alert_level: Optional[str] = None


class HourlyForecastItem(BaseModel):
    """Single hour in the forecast."""
    time: datetime
    temperature_c: float
    feels_like_c: float
    humidity_pct: float
    precipitation_mm: float
    precipitation_probability_pct: float
    wind_speed_kmh: float
    wind_direction_deg: float
    weather_code: int
    cloud_cover_pct: float


class WeatherResponse(BaseModel):
    """Full weather response sent to the frontend."""
    current: NormalizedWeather
    hourly_forecast: list[HourlyForecastItem] = []
    location_name: str = ""
    data_source: str = "open-meteo"
    cached: bool = False


# ──────────────────────────────────────────────
# Risk Assessment
# ──────────────────────────────────────────────

class RiskParameter(BaseModel):
    """A single parameter used in risk calculation, for transparency."""
    name: str
    value: float
    unit: str
    score: float  # 0.0 - 1.0
    threshold_used: str  # "watch" | "warning" | "critical"


class RiskAssessment(BaseModel):
    """Output of the risk engine for a single hazard type."""
    hazard_type: HazardType
    probability: float = Field(..., ge=0.0, le=1.0)
    confidence: Confidence
    severity: Severity
    parameters_used: list[RiskParameter] = []
    advisory: str = ""
    valid_until: Optional[datetime] = None
    location: Optional[GeoPoint] = None
    district_name: Optional[str] = None
    imd_warning: Optional[str] = None
    imd_alert_level: Optional[str] = None


class RiskMapFeature(BaseModel):
    """GeoJSON feature for risk map overlay."""
    type: str = "Feature"
    geometry: dict  # GeoJSON geometry
    properties: dict  # hazard_type, severity, probability, confidence


class RiskMapResponse(BaseModel):
    """GeoJSON FeatureCollection for the risk map."""
    type: str = "FeatureCollection"
    features: list[RiskMapFeature] = []


# ──────────────────────────────────────────────
# Chat / Agent
# ──────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str
    timestamp: Optional[datetime] = None


class ToolCall(BaseModel):
    """Record of a tool call made by the agent."""
    tool_name: str
    arguments: dict
    result_summary: str
    duration_ms: int = 0


class NavigationAction(BaseModel):
    """Instruction for the frontend to navigate to a screen."""
    screen: str  # "home" | "risk_map" | "alerts" | "settings"
    params: dict = {}


class ActionCard(BaseModel):
    """Interactive card rendered inline in chat."""
    card_type: str  # "weather" | "risk" | "map_link" | "advisory"
    title: str
    content: dict
    action_label: Optional[str] = None
    action_target: Optional[str] = None
    description: Optional[str] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    location_name: Optional[str] = Field(None, max_length=200)
    user_profile: UserProfile = UserProfile.GENERAL
    language: str = Field("en", max_length=10)
    history: list[ChatMessage] = Field(default=[], max_length=50)


class ChatResponse(BaseModel):
    """Full chat response (used for non-streaming fallback)."""
    text: str
    tool_calls: list[ToolCall] = []
    navigation_action: Optional[NavigationAction] = None
    cards: list[ActionCard] = []


# ──────────────────────────────────────────────
# Voice / Onboarding
# ──────────────────────────────────────────────

class VoiceOnboardingResponse(BaseModel):
    language_code: str
    language_name: str
    transcription: str
    confidence: float
    greeting: str


# ──────────────────────────────────────────────
# SafeRoute AI — Mountain & National Corridor Schemas
# ──────────────────────────────────────────────

class CorridorSegmentRisk(BaseModel):
    """Segment along a transit highway corridor."""
    segment_id: str
    from_point: str
    to_point: str
    coordinates: list[list[float]]  # [[lon, lat], ...]
    length_km: float
    elevation_m: int
    rainfall_24h_mm: float
    river_proximity: Optional[str] = None
    river_discharge_m3s: Optional[float] = None
    shear_zone_nearby: bool = False
    shear_zone_name: Optional[str] = None
    imd_alert: Optional[str] = None
    hazard_score: float  # 0.0 - 1.0
    clearance_status: str  # "green" | "yellow" | "orange" | "red"
    advisory: str


class CorridorRiskAssessment(BaseModel):
    """Full route resilience evaluation for a transit corridor."""
    corridor_id: str
    name: str
    highway_code: str
    region: str
    total_distance_km: float
    overall_safety: str  # "Safe (Green Clearance)" | "Moderate Caution" | "High Hazard (Orange)" | "Closed / Red Alert"
    composite_risk_score: float  # 0.0 - 1.0
    critical_segments_count: int
    recommended_departure_window: str
    emergency_shelters: list[dict]
    segments: list[CorridorSegmentRisk]
    generated_at: datetime
    simulated: bool = False


class CorridorSummary(BaseModel):
    """Brief metadata for corridor listing."""
    corridor_id: str
    name: str
    highway_code: str
    region: str
    total_distance_km: float
    primary_hazard: str
    endpoint_a: str
    endpoint_b: str


class LocationSearchResult(BaseModel):
    """Pan-India geocoded location result."""
    name: str
    district: str
    state: str
    country: str = "India"
    latitude: float
    longitude: float
    elevation_m: Optional[float] = None

