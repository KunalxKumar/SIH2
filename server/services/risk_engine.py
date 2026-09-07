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
from server.services.gis_service import gis_service, AUTHENTIC_DISTRICTS, AUTHENTIC_CORRIDORS
from server.models.schemas import (
    HazardType, Severity, Confidence, UserProfile,
    RiskAssessment, RiskParameter, GeoPoint,
    RiskMapResponse, RiskMapFeature,
    CorridorSegmentRisk, CorridorRiskAssessment,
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
        "river_discharge_m3s": {
            "watch": (120.0, 250.0),
            "warning": (250.0, 450.0),
            "critical": (450.0, float("inf")),
            "weight": 2.5,
            "unit": "m³/s",
            "amplifier": True,
            "amplifier_factor": 1.35,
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
    UserProfile.TRAVELER: {
        Severity.INFO: "Transit corridors into {district} are clear. Normal driving and mountain transit conditions.",
        Severity.WATCH: "⚠️ Travel notice for {district}: Wet surface and localized mist reducing visibility. Exercise caution on sharp mountain curves and pass cuttings.",
        Severity.WARNING: "🟠 TRAVEL WARNING: Elevated {hazard} hazard along {district} transit corridors ({probability}% probability). Avoid non-essential road journeys. Inquire at police checkposts before proceeding.",
        Severity.CRITICAL: "🔴 SEVERE TRANSIT SHUTDOWN: Critical {hazard} danger ({probability}% probability) across {district}. Highway corridors prone to active slope failures or flash torrents. Cease travel immediately and seek shelter at registered transit points.",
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

        # 1. Fetch weather data & live telemetry
        extended = await weather_service.get_extended_data(lat, lon)
        current_weather = await weather_service.get_current_weather(lat, lon)
        flood_data = await weather_service.get_flood_data(lat, lon) if hazard == HazardType.FLOOD else None

        # Resolve district and physical elevation dynamically from GIS Service
        gis_match = gis_service.find_district_by_coordinates(lat, lon)
        if gis_match:
            district_name = gis_match["district"]
        else:
            closest = gis_service.find_closest_pan_india_location(lat, lon)
            district_name = closest["name"]

        elevation_m = await gis_service.get_elevation(lat, lon)

        # Geomorphic filtering: Landslide requires slope/elevation; plains have negligible landslide hazard
        if hazard == HazardType.LANDSLIDE and elevation_m < 300:
            return RiskAssessment(
                hazard_type=hazard,
                probability=0.03,
                confidence=Confidence.VERY_HIGH,
                severity=Severity.INFO,
                advisory=f"{district_name} is in low-elevation flat terrain with negligible landslide hazard.",
                location=GeoPoint(latitude=lat, longitude=lon),
                district_name=district_name,
            )

        # 2. Map weather data to parameter names (including live river discharge if available)
        param_values = {
            "precipitation_mm_24h": extended.get("precipitation_mm_24h", 0),
            "precipitation_mm_1h": extended.get("precipitation_mm_1h_max", 0),
            "soil_moisture_m3": extended.get("soil_moisture_m3"),
        }

        if hazard == HazardType.FLOOD and flood_data:
            discharge = flood_data.get("current_discharge_m3s")
            if discharge is not None:
                param_values["river_discharge_m3s"] = discharge

        # 3. Score each parameter against authoritative thresholds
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

        # Continuous physical elevation / slope gradient adjustment
        if hazard == HazardType.LANDSLIDE:
            if elevation_m >= 2400:
                probability = min(probability * 1.25, 0.99)
            elif elevation_m >= 1100:
                probability = min(probability * 1.15, 0.99)
            elif elevation_m < 400:
                probability = probability * 0.35
        elif hazard == HazardType.FLOOD:
            if elevation_m < 350:
                probability = min(probability * 1.15, 0.99)

        probability = round(probability, 3)

        # 5. Dynamic Confidence based on real data age and parameter completeness
        confidence = self._calculate_confidence(
            data_age_seconds=current_weather.data_age_seconds,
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
        dist_warning = imd_warnings.get(district_name) or imd_warnings.get(district_name.upper())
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

        # Dynamically resolve location for regional context
        region_label = district
        try:
            loc = await weather_service.resolve_location(lat, lon)
            if loc:
                d_name = loc.get("district") or district
                s_name = loc.get("state") or "India"
                region_label = f"{d_name}, {s_name}"
        except Exception:
            pass

        # Try generating via Gemini for rich contextual intelligence
        try:
            client = genai.Client(api_key=settings.get_gemini_api_key())
            prompt = f"""You are the WeatherGPT Contextual Advisory Engine.
Generate exactly 3 concise, highly actionable safety advisory bullet points for a {profile.value.upper()} in {region_label}.

CARDINAL RULE — CONTEXTUAL ADVISORY ALWAYS:
- Explain what the numbers physically mean for the {profile.value.upper()}'s daily operations, safety, or assets.
- If FARMER: address soil saturation, runoff erosion, crop/livestock safety, or field work clearance.
- If TRAVELER: address road pass conditions, ghat slip risks, visibility, safe departure windows, or transit shelters.
- If AUTHORITY: address catchment discharge, drainage clearance, emergency team (SDRF/NDRF) staging, or public warnings.
- If GENERAL: address personal mobility, localized water stagnation, power line safety, or household preparedness.

Live telemetry:
- Hazard Evaluated: {assessment.hazard_type.value}
- Calculated Probability: {int(assessment.probability * 100)}% ({assessment.confidence.value} confidence)
- 24h Precipitation: {p_24h:.1f} mm
- Soil Moisture: {soil_m:.2f} m³/m³
- Official IMD Alert: {imd_alert} ({imd_w})

Return ONLY a valid JSON array of 3 strings (e.g. ["bullet 1", "bullet 2", "bullet 3"]). No other markdown, text, or wrappers."""

            for m in [settings.gemini_model, "gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]:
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
        elif profile == UserProfile.TRAVELER:
            if is_high:
                bullets = [
                    f"Active transit alert for {district}: 24h rainfall of {p_24h:.1f} mm creates elevated risk of road slips, rockfalls, and water stagnation.",
                    f"Official IMD advisory: {imd_alert} ({imd_w}). Defer non-essential highway transit and avoid night travel along steep ghat cuttings.",
                    f"Ensure vehicle emergency supplies are stocked, check live corridor clearances before departure, and note nearest relief shelters.",
                ]
            else:
                bullets = [
                    f"Transit corridors and arterial routes in {district} report clear conditions with {p_24h:.1f} mm 24h rainfall.",
                    f"IMD Status: {imd_alert} ({imd_w}). Safe for highway and regional travel; adhere to standard ghat and mountain curve speed limits.",
                    f"Slope and roadbed stability are rated normal with soil moisture holding at {soil_m:.2f} m³/m³.",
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
                    f"Exercise extreme caution near swollen streams and low-lying drainage paths in {district}; 24h rain at {p_24h:.1f} mm.",
                    f"Official IMD Warning: {imd_alert} ({imd_w}). Avoid unpaved paths and low causeways during peak rainfall windows.",
                    f"Keep emergency supplies and battery torches ready; report blocked culverts or retaining wall tilting to authorities (Dial 112).",
                ]
            else:
                bullets = [
                    f"Weather conditions in {district} are favorable for daily commutes and outdoor activities (24h Rain: {p_24h:.1f} mm).",
                    f"IMD Status: {imd_alert} ({imd_w}). Standard vigilance advised during seasonal cloud shifts.",
                    f"Ground stability is rated safe with soil moisture holding at {soil_m:.2f} m³/m³.",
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

    async def assess_all_hazards(self, lat: float, lon: float) -> list[RiskAssessment]:
        """Assess all primary hazards (Flood, Landslide) for a location simultaneously."""
        results = []
        for hazard in [HazardType.FLOOD, HazardType.LANDSLIDE]:
            res = await self.assess_risk(lat, lon, hazard)
            results.append(res)
        return results

    async def assess_corridor(self, corridor_id: str, simulate_scenario: bool = False) -> Optional[CorridorRiskAssessment]:
        """
        SafeRoute AI — Dynamic transit corridor resilience evaluation.
        Evaluates weather, river discharge, active shear zones, and IMD alerts segment-by-segment.
        """
        corridor = gis_service.get_corridor_data(corridor_id)
        if not corridor:
            return None

        milestones = corridor["milestones"]
        segments: list[CorridorSegmentRisk] = []
        critical_count = 0
        hazard_scores: list[float] = []

        imd_warnings = await weather_service.get_imd_district_warnings()

        for i in range(len(milestones) - 1):
            m_from = milestones[i]
            m_to = milestones[i + 1]

            mid_lat = (m_from["lat"] + m_to["lat"]) / 2
            mid_lon = (m_from["lon"] + m_to["lon"]) / 2

            # Telemetry for segment
            ext = await weather_service.get_extended_data(mid_lat, mid_lon)
            p_24h = ext.get("precipitation_mm_24h", 0)
            p_1h = ext.get("precipitation_mm_1h_max", 0)
            soil_m = ext.get("soil_moisture_m3", 0.35)

            # River discharge if adjoining river corridor
            river_discharge = None
            if m_to.get("river") or m_from.get("river"):
                flood_info = await weather_service.get_flood_data(mid_lat, mid_lon)
                if flood_info:
                    river_discharge = flood_info.get("current_discharge_m3s")

            # Known geological shear zones
            shear_zone = m_to.get("shear_zone") or m_from.get("shear_zone")
            shear_nearby = shear_zone is not None

            # Local official IMD warning
            district = m_to.get("district") or m_from.get("district")
            dist_warn = imd_warnings.get(district) or (imd_warnings.get(district.upper()) if district else None)
            imd_alert = dist_warn["warning_level"] if dist_warn else None

            # Dynamic segment danger scoring
            base_score = 0.08
            if p_24h > 100 or p_1h > 35:
                base_score += 0.45
            elif p_24h > 45 or p_1h > 18:
                base_score += 0.25

            if soil_m and soil_m > 0.45:
                base_score += 0.15

            if shear_nearby:
                base_score += 0.28

            if river_discharge and river_discharge > 250:
                base_score += 0.22

            if dist_warn:
                w_level = dist_warn.get("warning_level", "")
                if "Red" in w_level:
                    base_score += 0.30
                elif "Orange" in w_level:
                    base_score += 0.18

            if simulate_scenario:
                # Active high-elevation surge simulation
                if m_to.get("elevation_m", 0) > 1200 or shear_nearby:
                    base_score = max(base_score, 0.88)
                    p_24h = max(p_24h, 172.0)

            score = min(round(base_score, 2), 0.98)
            hazard_scores.append(score)

            if score >= 0.70:
                clearance = "red"
                critical_count += 1
                advisory = f"High danger on {m_from['name']} to {m_to['name']}: {'Active shear zone ' + shear_zone if shear_nearby else 'High precipitation runoff'}. Transit not advised."
            elif score >= 0.45:
                clearance = "orange"
                advisory = f"High caution on {m_from['name']} to {m_to['name']}. Heavy rain ({p_24h:.1f}mm); proceed only with day transit / emergency convoys."
            elif score >= 0.25:
                clearance = "yellow"
                advisory = f"Moderate caution on {m_from['name']} to {m_to['name']}. Wet surface; standard mountain driving vigilance."
            else:
                clearance = "green"
                advisory = f"Normal clearance on {m_from['name']} to {m_to['name']}. Telemetry well within baseline."

            segment_id = f"{corridor_id}-seg-{i+1}"
            coords = [[m_from["lon"], m_from["lat"]], [m_to["lon"], m_to["lat"]]]
            dist_km = round(abs(m_to["km"] - m_from["km"]), 1)

            segments.append(CorridorSegmentRisk(
                segment_id=segment_id,
                from_point=m_from["name"],
                to_point=m_to["name"],
                coordinates=coords,
                length_km=dist_km,
                elevation_m=m_to.get("elevation_m", 500),
                rainfall_24h_mm=round(p_24h, 1),
                river_proximity=m_to.get("river"),
                river_discharge_m3s=round(river_discharge, 1) if river_discharge else None,
                shear_zone_nearby=shear_nearby,
                shear_zone_name=shear_zone,
                imd_alert=imd_alert,
                hazard_score=score,
                clearance_status=clearance,
                advisory=advisory,
            ))

        avg_score = sum(hazard_scores) / max(len(hazard_scores), 1)
        if critical_count > 0 or avg_score >= 0.65:
            overall_safety = "Closed / Red Alert (Severe Transit Danger)"
            rec_window = "Transit Halted. Convoys held at base shelters pending SDRF road clearance."
        elif avg_score >= 0.45:
            overall_safety = "High Hazard (Orange Caution)"
            rec_window = "Restricted window: Transit recommended only between 08:00 and 15:00 IST."
        elif avg_score >= 0.25:
            overall_safety = "Moderate Caution (Watch Active)"
            rec_window = "Favorable transit window open for next 6 hours before forecasted evening rain."
        else:
            overall_safety = "Safe (Green Clearance)"
            rec_window = "Clear transit window open: All milestone telemetry within safe thresholds."

        return CorridorRiskAssessment(
            corridor_id=corridor_id,
            name=corridor["name"],
            highway_code=corridor["highway_code"],
            region=corridor["region"],
            total_distance_km=corridor["total_distance_km"],
            overall_safety=overall_safety,
            composite_risk_score=round(avg_score, 2),
            critical_segments_count=critical_count,
            recommended_departure_window=rec_window,
            emergency_shelters=corridor.get("emergency_shelters", []),
            segments=segments,
            generated_at=datetime.now(timezone.utc),
            simulated=simulate_scenario,
        )

    async def get_risk_map_geojson(self, hazard_filter: str = "all", simulate_scenario: bool = False) -> dict:
        """
        Generate GeoJSON FeatureCollection with authentic multi-vertex district polygons.
        Sourced from GIS Service (DataMeet / OSM WGS84 standard).
        """
        features = []

        # High-risk demo presets for Himalayan monsoon scenario
        scenario_overrides = {
            "Chamoli": {"flood_p": 0.84, "landslide_p": 0.91, "severity": Severity.CRITICAL, "confidence": Confidence.HIGH},
            "Rudraprayag": {"flood_p": 0.78, "landslide_p": 0.82, "severity": Severity.CRITICAL, "confidence": Confidence.HIGH},
            "Uttarkashi": {"flood_p": 0.68, "landslide_p": 0.75, "severity": Severity.WARNING, "confidence": Confidence.HIGH},
            "Tehri Garhwal": {"flood_p": 0.55, "landslide_p": 0.62, "severity": Severity.WARNING, "confidence": Confidence.MEDIUM},
            "Pithoragarh": {"flood_p": 0.35, "landslide_p": 0.68, "severity": Severity.WARNING, "confidence": Confidence.HIGH},
            "Dehradun": {"flood_p": 0.42, "landslide_p": 0.30, "severity": Severity.WATCH, "confidence": Confidence.HIGH},
            "Haridwar": {"flood_p": 0.28, "landslide_p": 0.05, "severity": Severity.INFO, "confidence": Confidence.HIGH},
        }

        for district_name, info in AUTHENTIC_DISTRICTS.items():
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

                # Authentic multi-vertex GeoJSON polygon from GIS Service
                boundary_polygon = {
                    "type": "Polygon",
                    "coordinates": [info["polygon"]],
                }

                features.append({
                    "type": "Feature",
                    "id": f"{district_name}-{hazard.value}",
                    "geometry": boundary_polygon,
                    "properties": {
                        "district": district_name,
                        "state": info.get("state", "Uttarakhand"),
                        "hazard_type": hazard.value,
                        "severity": sev.value,
                        "probability": round(prob, 2),
                        "confidence": conf.value,
                        "advisory": advisory,
                        "center": [info["lon"], info["lat"]],
                        "elevation": info.get("elevation_label", f"{info.get('elevation_m', 1000)}m"),
                        "terrain_type": info.get("terrain_type", "mountain"),
                    },
                })

        return {
            "type": "FeatureCollection",
            "features": features,
        }


# Singleton
risk_engine = RiskEngine()

