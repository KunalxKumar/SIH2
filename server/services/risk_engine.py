"""
Risk Engine — Deterministic probability/confidence risk scoring.
Converts raw weather parameters into risk assessments using published threshold tables.
The LLM NEVER computes risk scores — this engine is the single source of truth.
"""

import json
from datetime import datetime, timezone, timedelta
from typing import Optional

from google import genai
from server.core.config import settings
from server.core.redis_client import get_redis
from server.models.schemas import (
    HazardType, Severity, Confidence, UserProfile,
    RiskAssessment, RiskParameter, GeoPoint,
    RiskMapResponse, RiskMapFeature,
)
from server.services.weather_service import weather_service


# ──────────────────────────────────────────────
# Threshold tables (from IMD / NDMA criteria)
# ──────────────────────────────────────────────

THRESHOLDS = {
    HazardType.FLOOD: {
        "precipitation_mm_24h": {
            "watch": (64.5, 115.5),
            "warning": (115.5, 204.4),
            "critical": (204.4, float("inf")),
            "weight": 3.0,
            "unit": "mm/24h",
        },
        "precipitation_mm_1h": {
            "watch": (15.0, 30.0),
            "warning": (30.0, 50.0),
            "critical": (50.0, float("inf")),
            "weight": 2.0,
            "unit": "mm/h",
        },
        "soil_moisture_m3": {
            "watch": (0.35, 0.42),
            "warning": (0.42, 0.48),
            "critical": (0.48, float("inf")),
            "weight": 1.5,
            "unit": "m³/m³",
            "amplifier": True,
            "amplifier_factor": 1.3,
        },
    },
    HazardType.LANDSLIDE: {
        "precipitation_mm_24h": {
            "watch": (50.0, 100.0),
            "warning": (100.0, 150.0),
            "critical": (150.0, float("inf")),
            "weight": 3.0,
            "unit": "mm/24h",
        },
        "precipitation_mm_1h": {
            "watch": (20.0, 35.0),
            "warning": (35.0, 50.0),
            "critical": (50.0, float("inf")),
            "weight": 2.5,
            "unit": "mm/h",
        },
        "soil_moisture_m3": {
            "watch": (0.40, 0.45),
            "warning": (0.45, 0.50),
            "critical": (0.50, float("inf")),
            "weight": 2.0,
            "unit": "m³/m³",
            "amplifier": True,
            "amplifier_factor": 1.4,
        },
    },
}

# Uttarakhand districts with centroids for risk assessment
UTTARAKHAND_DISTRICTS = {
    "Dehradun": {"lat": 30.3165, "lon": 78.0322, "elevation": "high", "flood_prone": True, "landslide_prone": True},
    "Haridwar": {"lat": 29.9457, "lon": 78.1642, "elevation": "low", "flood_prone": True, "landslide_prone": False},
    "Tehri Garhwal": {"lat": 30.3930, "lon": 78.4810, "elevation": "high", "flood_prone": True, "landslide_prone": True},
    "Uttarkashi": {"lat": 30.7268, "lon": 78.4354, "elevation": "very_high", "flood_prone": True, "landslide_prone": True},
    "Chamoli": {"lat": 30.4025, "lon": 79.3301, "elevation": "very_high", "flood_prone": True, "landslide_prone": True},
    "Rudraprayag": {"lat": 30.2840, "lon": 78.9800, "elevation": "high", "flood_prone": True, "landslide_prone": True},
    "Pauri Garhwal": {"lat": 30.1470, "lon": 78.7760, "elevation": "high", "flood_prone": True, "landslide_prone": True},
    "Pithoragarh": {"lat": 29.5826, "lon": 80.2181, "elevation": "very_high", "flood_prone": False, "landslide_prone": True},
    "Bageshwar": {"lat": 29.8380, "lon": 79.7710, "elevation": "high", "flood_prone": True, "landslide_prone": True},
    "Almora": {"lat": 29.5971, "lon": 79.6591, "elevation": "high", "flood_prone": False, "landslide_prone": True},
    "Nainital": {"lat": 29.3919, "lon": 79.4542, "elevation": "high", "flood_prone": True, "landslide_prone": True},
    "Champawat": {"lat": 29.3319, "lon": 80.0910, "elevation": "medium", "flood_prone": False, "landslide_prone": True},
    "Udham Singh Nagar": {"lat": 28.9800, "lon": 79.4060, "elevation": "low", "flood_prone": True, "landslide_prone": False},
}

# Advisory templates by profile
ADVISORY_TEMPLATES = {
    UserProfile.GENERAL: {
        Severity.INFO: "Weather conditions are normal in {district}. No immediate action required.",
        Severity.WATCH: "⚠️ Be aware: {hazard} conditions are developing in {district}. Stay informed and avoid unnecessary travel to risk areas.",
        Severity.WARNING: "🟠 WARNING: Significant {hazard} risk in {district} ({probability}% probability). Prepare emergency supplies, secure belongings, and stay updated on evacuation routes.",
        Severity.CRITICAL: "🔴 CRITICAL ALERT: Severe {hazard} risk in {district} ({probability}% probability). Evacuate if in low-lying/unstable areas immediately. Contact local disaster authorities. Do not attempt to cross flooded roads or unstable slopes.",
    },
    UserProfile.FARMER: {
        Severity.INFO: "Normal conditions for farming in {district}. Good window for field operations.",
        Severity.WATCH: "⚠️ Farmers in {district}: {hazard} risk is building. Consider harvesting ripe crops early. Secure irrigation equipment and livestock shelters.",
        Severity.WARNING: "🟠 Farmers in {district}: HIGH {hazard} risk ({probability}%). Move livestock to higher ground. Drain waterlogged fields if possible. Do not work in steep, rain-soaked fields — landslide danger.",
        Severity.CRITICAL: "🔴 CRITICAL for farmers in {district}: {probability}% {hazard} probability. Evacuate livestock immediately. Crop loss is likely — document for insurance claims. Do NOT enter fields until all-clear is given.",
    },
    UserProfile.AUTHORITY: {
        Severity.INFO: "Standard conditions in {district}. No activation required.",
        Severity.WATCH: "📋 Advisory for {district}: {hazard} watch active. Pre-position response teams. Verify communication channels with block-level officers. Review evacuation routes.",
        Severity.WARNING: "🟠 {district} — {hazard} WARNING ({probability}%, confidence: {confidence}). Activate Stage 2 response. Deploy NDRF/SDRF teams. Issue public warnings via all channels. Prepare relief camps.",
        Severity.CRITICAL: "🔴 {district} — CRITICAL {hazard} ({probability}%, confidence: {confidence}). Activate full emergency response. Mandatory evacuation of high-risk zones. Request additional NDRF battalions. Establish field hospitals. Report to State EOC immediately.",
    },
}


class RiskEngine:
    """Deterministic risk scoring engine."""

    def _score_parameter(self, value: float, thresholds: dict) -> tuple[float, str]:
        """
        Score a single parameter against its thresholds.
        Returns (score 0.0-1.0, threshold_level_used).
        """
        if value is None:
            return 0.0, "none"

        watch = thresholds["watch"]
        warning = thresholds["warning"]
        critical = thresholds["critical"]

        if value < watch[0]:
            return 0.0, "below_watch"
        elif watch[0] <= value < watch[1]:
            # Linear interpolation within watch range
            ratio = (value - watch[0]) / (watch[1] - watch[0])
            return 0.15 + ratio * 0.25, "watch"  # 0.15 - 0.40
        elif warning[0] <= value < warning[1]:
            ratio = (value - warning[0]) / (warning[1] - warning[0])
            return 0.40 + ratio * 0.30, "warning"  # 0.40 - 0.70
        else:
            # Critical — sigmoid-like cap approaching 0.95
            overshoot = (value - critical[0]) / max(critical[0], 1)
            score = 0.70 + min(overshoot * 0.5, 0.25)
            return min(score, 0.95), "critical"

    def _calculate_confidence(
        self, data_age_seconds: int, num_params: int, total_possible: int
    ) -> Confidence:
        """Calculate confidence based on data quality factors."""
        # Data freshness score (0-1)
        if data_age_seconds < 900:       # < 15 min
            freshness = 1.0
        elif data_age_seconds < 3600:    # < 1 hour
            freshness = 0.8
        elif data_age_seconds < 7200:    # < 2 hours
            freshness = 0.5
        else:
            freshness = 0.3

        # Parameter coverage score (0-1)
        coverage = num_params / max(total_possible, 1)

        # Combined confidence
        score = (freshness * 0.6) + (coverage * 0.4)

        if score >= 0.85:
            return Confidence.VERY_HIGH
        elif score >= 0.7:
            return Confidence.HIGH
        elif score >= 0.5:
            return Confidence.MEDIUM
        elif score >= 0.3:
            return Confidence.LOW
        else:
            return Confidence.VERY_LOW

    def _severity_from_probability(self, probability: float) -> Severity:
        """Map probability to severity level."""
        if probability >= 0.8:
            return Severity.CRITICAL
        elif probability >= 0.6:
            return Severity.WARNING
        elif probability >= 0.3:
            return Severity.WATCH
        else:
            return Severity.INFO

    async def assess_risk(
        self, lat: float, lon: float, hazard: HazardType
    ) -> RiskAssessment:
        """
        Full risk assessment pipeline:
        1. Fetch extended weather data
        2. Score each parameter against thresholds
        3. Weighted aggregation
        4. Apply amplifiers
        5. Calculate confidence
        6. Return structured assessment
        """
        if hazard not in THRESHOLDS:
            return RiskAssessment(
                hazard_type=hazard,
                probability=0.0,
                confidence=Confidence.LOW,
                severity=Severity.INFO,
                advisory="Risk assessment not available for this hazard type.",
                location=GeoPoint(latitude=lat, longitude=lon),
            )

        # 1. Fetch weather data
        extended = await weather_service.get_extended_data(lat, lon)
        flood_data = await weather_service.get_flood_data(lat, lon) if hazard == HazardType.FLOOD else None

        # Find closest district
        district_name = self._find_closest_district(lat, lon)
        district_info = UTTARAKHAND_DISTRICTS.get(district_name, {})

        # Check if this hazard is relevant to the district
        if hazard == HazardType.FLOOD and not district_info.get("flood_prone", True):
            return RiskAssessment(
                hazard_type=hazard,
                probability=0.05,
                confidence=Confidence.HIGH,
                severity=Severity.INFO,
                advisory=f"{district_name} has low historical flood risk.",
                location=GeoPoint(latitude=lat, longitude=lon),
                district_name=district_name,
            )
        if hazard == HazardType.LANDSLIDE and not district_info.get("landslide_prone", True):
            return RiskAssessment(
                hazard_type=hazard,
                probability=0.05,
                confidence=Confidence.HIGH,
                severity=Severity.INFO,
                advisory=f"{district_name} has low historical landslide risk (low elevation, flat terrain).",
                location=GeoPoint(latitude=lat, longitude=lon),
                district_name=district_name,
            )

        # 2. Map weather data to parameter names
        param_values = {
            "precipitation_mm_24h": extended.get("precipitation_mm_24h", 0),
            "precipitation_mm_1h": extended.get("precipitation_mm_1h_max", 0),
            "soil_moisture_m3": extended.get("soil_moisture_m3"),
        }

        # 3. Score each parameter
        thresholds = THRESHOLDS[hazard]
        scored_params: list[RiskParameter] = []
        weighted_sum = 0.0
        weight_total = 0.0
        amplifier_total = 1.0
        num_valid = 0

        for param_name, param_config in thresholds.items():
            value = param_values.get(param_name)
            if value is None:
                continue

            score, level = self._score_parameter(value, param_config)
            weight = param_config["weight"]

            scored_params.append(RiskParameter(
                name=param_name,
                value=round(value, 3),
                unit=param_config["unit"],
                score=round(score, 3),
                threshold_used=level,
            ))

            if param_config.get("amplifier") and score > 0.3:
                amplifier_total *= param_config.get("amplifier_factor", 1.0)
            else:
                weighted_sum += score * weight
                weight_total += weight

            num_valid += 1

        # 4. Aggregation
        if weight_total > 0:
            probability = weighted_sum / weight_total
        else:
            probability = 0.0

        # Apply amplifiers
        probability = min(probability * amplifier_total, 0.99)

        # Elevation amplifier for landslides (Uttarakhand-specific)
        if hazard == HazardType.LANDSLIDE:
            elevation = district_info.get("elevation", "medium")
            if elevation == "very_high":
                probability = min(probability * 1.2, 0.99)
            elif elevation == "high":
                probability = min(probability * 1.1, 0.99)

        probability = round(probability, 3)

        # 5. Confidence
        confidence = self._calculate_confidence(
            data_age_seconds=0,  # Fresh fetch
            num_params=num_valid,
            total_possible=len(thresholds),
        )

        # 6. Severity
        severity = self._severity_from_probability(probability)

        # 7. Advisory
        advisory = self._generate_advisory(
            hazard, severity, probability, confidence, district_name, UserProfile.GENERAL
        )

        # Fetch live IMD warning for this district
        imd_warnings = await weather_service.get_imd_district_warnings()
        dist_warning = imd_warnings.get(district_name)
        imd_warning_text = dist_warning["hazard_summary"] if dist_warning else None
        imd_alert = dist_warning["warning_level"] if dist_warning else None

        return RiskAssessment(
            hazard_type=hazard,
            probability=probability,
            confidence=confidence,
            severity=severity,
            parameters_used=scored_params,
            advisory=advisory,
            valid_until=datetime.now(timezone.utc) + timedelta(hours=1),
            location=GeoPoint(latitude=lat, longitude=lon),
            district_name=district_name,
            imd_warning=imd_warning_text,
            imd_alert_level=imd_alert,
        )

    def _find_closest_district(self, lat: float, lon: float) -> str:
        """Find the closest Uttarakhand district to a lat/lon."""
        min_dist = float("inf")
        closest = "Unknown"
        for name, info in UTTARAKHAND_DISTRICTS.items():
            dist = (lat - info["lat"]) ** 2 + (lon - info["lon"]) ** 2
            if dist < min_dist:
                min_dist = dist
                closest = name
        return closest

    def _generate_advisory(
        self, hazard: HazardType, severity: Severity, probability: float,
        confidence: Confidence, district: str, profile: UserProfile,
    ) -> str:
        """Generate advisory text from templates."""
        templates = ADVISORY_TEMPLATES.get(profile, ADVISORY_TEMPLATES[UserProfile.GENERAL])
        template = templates.get(severity, templates[Severity.INFO])
        return template.format(
            hazard=hazard.value.replace("_", " ").title(),
            district=district,
            probability=int(probability * 100),
            confidence=confidence.value.replace("_", " ").title(),
        )

    async def generate_contextual_bullets(
        self, district: str, profile: UserProfile, assessment: RiskAssessment, lat: float, lon: float
    ) -> list[str]:
        """
        Generate dynamic, contextual advisory bullets for the specific district, user profile,
        live atmospheric telemetry, and official IMD warnings. Cached in Redis for 15 minutes.
        """
        cache_key = f"advisory:bullets:{district}:{profile.value}:{assessment.hazard_type.value}"
        redis = await get_redis()
        cached = await redis.get(cache_key)
        if cached:
            try:
                return json.loads(cached)
            except Exception:
                pass

        p_24h = next((p.value for p in assessment.parameters_used if "24h" in p.name), 0)
        soil_m = next((p.value for p in assessment.parameters_used if "soil" in p.name), 0.35)
        imd_alert = assessment.imd_alert_level or "Normal"
        imd_w = assessment.imd_warning or "Baseline atmospheric conditions"

        # Try generating via Gemini for rich contextual intelligence
        try:
            client = genai.Client(api_key=settings.gemini_api_key)
            prompt = f"""Generate exactly 3 concise, highly actionable safety advisory bullet points for a {profile.value.upper()} in {district}, Uttarakhand.
Live conditions:
- Hazard Evaluated: {assessment.hazard_type.value}
- Calculated Probability: {int(assessment.probability * 100)}% ({assessment.confidence.value} confidence)
- 24h Precipitation: {p_24h:.1f} mm
- Soil Moisture: {soil_m:.2f} m³/m³
- Official IMD Alert: {imd_alert} ({imd_w})

Return ONLY a valid JSON array of 3 strings (e.g. ["bullet 1", "bullet 2", "bullet 3"]). No other markdown, text, or wrappers."""

            for m in [settings.gemini_model, "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-3.6-flash"]:
                try:
                    res = await client.aio.models.generate_content(model=m, contents=prompt)
                    if res.text:
                        clean_text = res.text.strip()
                        if "```" in clean_text:
                            clean_text = clean_text.split("```")[1]
                            if clean_text.startswith("json"):
                                clean_text = clean_text[4:]
                            clean_text = clean_text.strip()
                        bullets = json.loads(clean_text)
                        if isinstance(bullets, list) and len(bullets) > 0:
                            await redis.set(cache_key, json.dumps(bullets), ex=900)
                            return bullets
                except Exception:
                    continue
        except Exception as e:
            print(f"[RiskEngine] Contextual bullet generation error: {e}")

        # Parameter-grounded dynamic fallback (always tailored to real data)
        is_high = assessment.severity in [Severity.WARNING, Severity.CRITICAL]
        if profile == UserProfile.FARMER:
            if is_high:
                bullets = [
                    f"Postpone nitrogen fertilization across {district} terraces; 24h rainfall of {p_24h:.1f} mm poses high runoff erosion risk.",
                    f"Clear hillside terrace drainage channels (Gools) to manage active soil saturation ({soil_m:.2f} m³/m³).",
                    f"Official IMD advisory: {imd_alert} ({imd_w}). Relocate livestock to elevated covered sheds away from seasonal ravines (Gaderas).",
                ]
            else:
                bullets = [
                    f"Terrace soil moisture across {district} sits at a stable {soil_m:.2f} m³/m³; suitable for seasonal weeding and planting.",
                    f"Antecedent rainfall ({p_24h:.1f} mm over 24h) presents no current waterlogging danger on agricultural slopes.",
                    f"IMD Status: {imd_alert}. Maintain standard terrace irrigation without flood precautions.",
                ]
        elif profile == UserProfile.AUTHORITY:
            if is_high:
                bullets = [
                    f"Preposition JCBs and earthmovers at vulnerable slide zones across {district} corridors (IMD Alert: {imd_alert}).",
                    f"Maintain 30-minute telemetry checks on river discharge; current 24h rainfall accumulation is {p_24h:.1f} mm.",
                    f"Put local SDRF Quick Response Teams on alert for catchment basins with soil moisture at {soil_m:.2f} m³/m³.",
                ]
            else:
                bullets = [
                    f"All highway arterial corridors in {district} operating under normal green clearance with {p_24h:.1f} mm 24h rain.",
                    f"Watershed river gauge levels remain within normal seasonal discharge thresholds.",
                    f"IMD Status: {imd_alert}. Standard routine monitoring active at District Emergency Operations Centre.",
                ]
        else:
            if is_high:
                bullets = [
                    f"Exercise extreme caution near swollen mountain streams and seasonal ravines in {district}; 24h rain at {p_24h:.1f} mm.",
                    f"Official IMD Warning: {imd_alert} ({imd_w}). Avoid night travel across steep mountain pass cuttings.",
                    f"Keep emergency supplies and battery torches ready; report blocked culverts or retaining wall tilting to authorities (Dial 112).",
                ]
            else:
                bullets = [
                    f"Weather conditions in {district} are favorable for local transit and pilgrimage routes (24h Rain: {p_24h:.1f} mm).",
                    f"IMD Status: {imd_alert} ({imd_w}). Standard vigilance advised when ascending high-altitude mountain passes.",
                    f"Slope stability is rated safe with soil moisture holding at {soil_m:.2f} m³/m³.",
                ]

        await redis.set(cache_key, json.dumps(bullets), ex=900)
        return bullets

    async def get_advisory(
        self, lat: float, lon: float, hazard: HazardType, profile: UserProfile
    ) -> dict:
        """Get a profile-specific advisory with contextual recommendations."""
        assessment = await self.assess_risk(lat, lon, hazard)
        advisory = self._generate_advisory(
            hazard, assessment.severity, assessment.probability,
            assessment.confidence, assessment.district_name or "the area", profile,
        )
        bullets = await self.generate_contextual_bullets(
            assessment.district_name or "Uttarakhand", profile, assessment, lat, lon
        )
        return {
            "advisory": advisory,
            "bullets": bullets,
            "profile": profile.value,
            "hazard_type": hazard.value,
            "severity": assessment.severity.value,
            "probability": assessment.probability,
            "confidence": assessment.confidence.value,
            "district": assessment.district_name,
            "imd_warning": assessment.imd_warning,
            "imd_alert_level": assessment.imd_alert_level,
        }

    async def get_risk_map_geojson(self, hazard_filter: str = "all", simulate_scenario: bool = False) -> dict:
        """
        Generate GeoJSON FeatureCollection with risk zones for all 13 Uttarakhand districts.
        Always returns features so the entire region is visualised with its current status.
        """
        features = []

        # High-risk demo presets for Uttarakhand monsoon scenario
        scenario_overrides = {
            "Chamoli": {"flood_p": 0.84, "landslide_p": 0.91, "severity": Severity.CRITICAL, "confidence": Confidence.HIGH},
            "Rudraprayag": {"flood_p": 0.78, "landslide_p": 0.82, "severity": Severity.CRITICAL, "confidence": Confidence.HIGH},
            "Uttarkashi": {"flood_p": 0.68, "landslide_p": 0.75, "severity": Severity.WARNING, "confidence": Confidence.HIGH},
            "Tehri Garhwal": {"flood_p": 0.55, "landslide_p": 0.62, "severity": Severity.WARNING, "confidence": Confidence.MEDIUM},
            "Pithoragarh": {"flood_p": 0.35, "landslide_p": 0.68, "severity": Severity.WARNING, "confidence": Confidence.HIGH},
            "Dehradun": {"flood_p": 0.42, "landslide_p": 0.30, "severity": Severity.WATCH, "confidence": Confidence.HIGH},
            "Haridwar": {"flood_p": 0.28, "landslide_p": 0.05, "severity": Severity.INFO, "confidence": Confidence.HIGH},
        }

        for district_name, info in UTTARAKHAND_DISTRICTS.items():
            hazards_to_check = []
            if hazard_filter == "all":
                hazards_to_check = [HazardType.FLOOD, HazardType.LANDSLIDE]
            else:
                try:
                    h = HazardType(hazard_filter)
                    hazards_to_check = [h]
                except ValueError:
                    hazards_to_check = [HazardType.FLOOD]

            for hazard in hazards_to_check:
                if simulate_scenario and district_name in scenario_overrides:
                    override = scenario_overrides[district_name]
                    prob = override["flood_p"] if hazard == HazardType.FLOOD else override["landslide_p"]
                    sev = self._severity_from_probability(prob)
                    conf = override["confidence"]
                    advisory = self._generate_advisory(hazard, sev, prob, conf, district_name, UserProfile.GENERAL)
                else:
                    assessment = await self.assess_risk(info["lat"], info["lon"], hazard)
                    prob = assessment.probability
                    sev = assessment.severity
                    conf = assessment.confidence
                    advisory = assessment.advisory

                delta_lat = 0.18
                delta_lon = 0.22
                bbox_polygon = {
                    "type": "Polygon",
                    "coordinates": [[
                        [round(info["lon"] - delta_lon, 4), round(info["lat"] - delta_lat, 4)],
                        [round(info["lon"] + delta_lon, 4), round(info["lat"] - delta_lat, 4)],
                        [round(info["lon"] + delta_lon, 4), round(info["lat"] + delta_lat, 4)],
                        [round(info["lon"] - delta_lon, 4), round(info["lat"] + delta_lat, 4)],
                        [round(info["lon"] - delta_lon, 4), round(info["lat"] - delta_lat, 4)],
                    ]]
                }

                features.append({
                    "type": "Feature",
                    "id": f"{district_name}-{hazard.value}",
                    "geometry": bbox_polygon,
                    "properties": {
                        "district": district_name,
                        "hazard_type": hazard.value,
                        "severity": sev.value,
                        "probability": round(prob, 2),
                        "confidence": conf.value,
                        "advisory": advisory,
                        "center": [info["lon"], info["lat"]],
                        "elevation": info.get("elevation", "medium"),
                    },
                })

        return {
            "type": "FeatureCollection",
            "features": features,
        }


# Singleton
risk_engine = RiskEngine()
