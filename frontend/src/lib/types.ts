export type HazardType = 'flood' | 'landslide' | 'cyclone' | 'heatwave' | 'cold_wave' | 'thunderstorm' | 'air_quality';
export type Severity = 'info' | 'watch' | 'warning' | 'critical';
export type Confidence = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
export type UserProfile = 'general' | 'farmer' | 'authority';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface NormalizedWeather {
  location: GeoPoint;
  location_name: string;
  timestamp: string;
  valid_from: string;
  valid_to: string;
  source: string;
  model?: string | null;
  temperature_c: number;
  feels_like_c: number;
  humidity_pct: number;
  pressure_hpa: number;
  wind_speed_kmh: number;
  wind_direction_deg: number;
  wind_gust_kmh?: number | null;
  precipitation_mm: number;
  precipitation_probability_pct: number;
  cloud_cover_pct: number;
  visibility_m?: number | null;
  uv_index?: number | null;
  weather_code?: number | null;
  soil_moisture_m3?: number | null;
  river_discharge_m3s?: number | null;
  aqi?: number | null;
  pm25?: number | null;
  data_age_seconds: number;
  source_reliability: number;
  imd_warning?: string | null;
  imd_alert_level?: string | null;
}

export interface HourlyForecastItem {
  time: string;
  temperature_c: number;
  feels_like_c: number;
  humidity_pct: number;
  precipitation_mm: number;
  precipitation_probability_pct: number;
  wind_speed_kmh: number;
  wind_direction_deg: number;
  weather_code: number;
  cloud_cover_pct: number;
}

export interface WeatherResponse {
  current: NormalizedWeather;
  hourly_forecast: HourlyForecastItem[];
  location_name: string;
  data_source: string;
  cached?: boolean;
}

export interface RiskParameter {
  name: string;
  value: number;
  unit: string;
  score: number;
  threshold_used: string;
}

export interface RiskAssessment {
  hazard_type: HazardType;
  probability: number;
  confidence: Confidence;
  severity: Severity;
  parameters_used: RiskParameter[];
  advisory: string;
  valid_until?: string | null;
  location?: GeoPoint | null;
  district_name?: string | null;
  imd_warning?: string | null;
  imd_alert_level?: string | null;
}

export interface ContextualAdvisoryResponse {
  advisory: string;
  bullets: string[];
  profile: string;
  hazard_type: string;
  severity: Severity;
  probability: number;
  confidence: Confidence;
  district?: string;
  imd_warning?: string | null;
  imd_alert_level?: string | null;
}

export interface ImdWarningItem {
  district: string;
  imd_id: string;
  color_hex: string;
  warning_level: string;
  bulletin: string;
  hazard_summary: string;
  source: string;
  updated_at: string;
}

export interface RiskMapFeature {
  type: 'Feature';
  id?: string | number;
  geometry: {
    type: string;
    coordinates: number[] | number[][] | number[][][] | number[][][][];
  };
  properties: {
    district: string;
    hazard_type: string;
    severity: Severity;
    probability: number;
    confidence: Confidence;
    advisory: string;
    center?: [number, number];
    elevation?: string;
  };
}

export interface RiskMapResponse {
  type: 'FeatureCollection';
  features: RiskMapFeature[];
}

export interface ToolCall {
  tool_name: string;
  arguments: Record<string, unknown>;
  result_summary: string;
  duration_ms: number;
}

export interface NavigationAction {
  screen: 'home' | 'risk_map' | 'alerts' | 'settings';
  params?: Record<string, unknown>;
}

export interface ActionCard {
  card_type: 'weather' | 'risk' | 'map_link' | 'advisory' | 'corridor_safety' | 'alert' | string;
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: Record<string, any>;
  action_label?: string | null;
  action_target?: string | null;
  description?: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  tool_calls?: ToolCall[];
  cards?: ActionCard[];
  navigation_action?: NavigationAction;
}

export interface VoiceOnboardingResponse {
  language_code: string;
  language_name: string;
  transcription: string;
  confidence: number;
  greeting: string;
}

export interface DistrictInfo {
  name: string;
  lat: number;
  lon: number;
  elevation: string;
  flood_prone: boolean;
  landslide_prone: boolean;
}

export interface ChatRequest {
  message: string;
  latitude?: number;
  longitude?: number;
  location_name?: string;
  user_profile?: string;
  language?: string;
  history?: Array<{ role: string; content: string }>;
}

export interface ChatResponse {
  text: string;
  tool_calls?: ToolCall[];
  navigation_action?: NavigationAction;
  cards?: ActionCard[];
}

export interface CorridorSegmentRisk {
  segment_id: string;
  from_point: string;
  to_point: string;
  coordinates: [number, number][]; // [[lon, lat], ...]
  length_km: number;
  elevation_m: number;
  rainfall_24h_mm: number;
  river_proximity?: string | null;
  river_discharge_m3s?: number | null;
  shear_zone_nearby: boolean;
  shear_zone_name?: string | null;
  imd_alert?: string | null;
  hazard_score: number;
  clearance_status: 'green' | 'yellow' | 'orange' | 'red';
  advisory: string;
}

export interface CorridorRiskAssessment {
  corridor_id: string;
  name: string;
  highway_code: string;
  region: string;
  total_distance_km: number;
  overall_safety: string;
  composite_risk_score: number;
  critical_segments_count: number;
  recommended_departure_window: string;
  emergency_shelters: Array<{
    name: string;
    location: string;
    km: number;
    capacity: number;
    phone: string;
  }>;
  segments: CorridorSegmentRisk[];
  generated_at: string;
  simulated: boolean;
}

export interface CorridorSummary {
  corridor_id: string;
  name: string;
  highway_code: string;
  region: string;
  total_distance_km: number;
  primary_hazard: string;
  endpoint_a: string;
  endpoint_b: string;
}

export interface LocationSearchResult {
  name: string;
  district: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation_m?: number;
}


