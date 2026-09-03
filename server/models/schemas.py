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


class ChatRequest(BaseModel):
    message: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_name: Optional[str] = None
    user_profile: UserProfile = UserProfile.GENERAL
    language: str = "en"
    history: list[ChatMessage] = []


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
