"""
Agent Service — Gemini-powered conversational AI with tool calling.
The agent orchestrates weather, risk, GIS, and advisory tools.
It NEVER invents weather data or calculates risk scores itself.
"""

import json
import time
from datetime import datetime, timezone
from typing import AsyncGenerator

from google import genai
from google.genai.types import (
    Content, Part, Tool, FunctionDeclaration,
    GenerateContentConfig, GoogleSearch,
)

from server.core.config import settings
from server.models.schemas import (
    ChatRequest, ChatResponse, ToolCall, NavigationAction, ActionCard,
    HazardType, UserProfile, ChatMessage,
)
from server.services.weather_service import weather_service
from server.services.risk_engine import risk_engine


# ──────────────────────────────────────────────
# Tool Definitions
# ──────────────────────────────────────────────

TOOL_DECLARATIONS = [
    FunctionDeclaration(
        name="get_current_weather",
        description="Get current weather conditions for a location. Returns temperature, humidity, wind, precipitation, and other meteorological data from authoritative sources. Use this when the user asks about current weather conditions.",
        parameters={
            "type": "object",
            "properties": {
                "latitude": {"type": "number", "description": "Latitude of the location (-90 to 90)"},
                "longitude": {"type": "number", "description": "Longitude of the location (-180 to 180)"},
                "location_name": {"type": "string", "description": "Human-readable location name"},
            },
            "required": ["latitude", "longitude"],
        },
    ),
    FunctionDeclaration(
        name="get_weather_forecast",
        description="Get hourly weather forecast for a location. Returns forecast data for the next 24-48 hours including temperature, precipitation probability, and wind.",
        parameters={
            "type": "object",
            "properties": {
                "latitude": {"type": "number", "description": "Latitude"},
                "longitude": {"type": "number", "description": "Longitude"},
                "hours": {"type": "integer", "description": "Number of forecast hours (1-48, default 24)"},
            },
            "required": ["latitude", "longitude"],
        },
    ),
    FunctionDeclaration(
        name="assess_risk",
        description="Assess the risk of a specific weather hazard (flood or landslide) at a location. Returns probability (0-1), confidence level, severity, and the specific weather parameters that contributed to the score. ALWAYS use this tool for risk assessment — never calculate risk yourself.",
        parameters={
            "type": "object",
            "properties": {
                "latitude": {"type": "number", "description": "Latitude"},
                "longitude": {"type": "number", "description": "Longitude"},
                "hazard_type": {
                    "type": "string",
                    "enum": ["flood", "landslide"],
                    "description": "Type of hazard to assess",
                },
            },
            "required": ["latitude", "longitude", "hazard_type"],
        },
    ),
    FunctionDeclaration(
        name="get_risk_map_data",
        description="Get GeoJSON data showing risk zones across Uttarakhand districts, colored by severity. Use when the user asks to see a map, visualization, or wants to understand spatial risk distribution.",
        parameters={
            "type": "object",
            "properties": {
                "hazard_type": {
                    "type": "string",
                    "enum": ["flood", "landslide", "all"],
                    "description": "Filter by hazard type, or 'all' for all hazards",
                },
            },
            "required": ["hazard_type"],
        },
    ),
    FunctionDeclaration(
        name="get_contextual_advisory",
        description="Generate a contextual advisory tailored to a specific user profile (general public, farmer, or disaster authority). Returns actionable recommendations based on current weather and risk conditions.",
        parameters={
            "type": "object",
            "properties": {
                "latitude": {"type": "number", "description": "Latitude"},
                "longitude": {"type": "number", "description": "Longitude"},
                "hazard_type": {
                    "type": "string",
                    "enum": ["flood", "landslide"],
                },
                "user_profile": {
                    "type": "string",
                    "enum": ["general", "farmer", "authority"],
                    "description": "User profile for tailored advice",
                },
            },
            "required": ["latitude", "longitude", "hazard_type", "user_profile"],
        },
    ),
    FunctionDeclaration(
        name="get_imd_warnings",
        description="Get official real-time meteorological warning bulletins and alert levels (Red, Orange, Yellow, Green) directly from the India Meteorological Department (IMD) website for Uttarakhand districts. Use this when the user asks about official weather warnings, alerts, or safety notices.",
        parameters={
            "type": "object",
            "properties": {
                "district": {
                    "type": "string",
                    "description": "Uttarakhand district name (e.g., 'Dehradun', 'Chamoli', 'Nainital'). If omitted, returns warnings for all districts.",
                },
            },
        },
    ),
    FunctionDeclaration(
        name="navigate_app",
        description="Navigate the user to a specific screen in the WeatherGPT application. Use when the user says 'show me', 'open', or 'go to' a specific view like the risk map or alerts.",
        parameters={
            "type": "object",
            "properties": {
                "screen": {
                    "type": "string",
                    "enum": ["home", "risk_map", "alerts", "settings"],
                    "description": "Target screen to navigate to",
                },
                "params": {
                    "type": "object",
                    "description": "Optional parameters (e.g., hazard_type filter, location center)",
                },
            },
            "required": ["screen"],
        },
    ),
]


# ──────────────────────────────────────────────
# System Prompt
# ──────────────────────────────────────────────

SYSTEM_PROMPT = """You are WeatherGPT, an advanced, articulate AI meteorologist and disaster-intelligence assistant dedicated to the Himalayan state of Uttarakhand, India (all 13 districts: Dehradun, Haridwar, Tehri Garhwal, Pauri Garhwal, Uttarkashi, Chamoli, Rudraprayag, Almora, Bageshwar, Pithoragarh, Champawat, Nainital, and Udham Singh Nagar).

YOUR IDENTITY & CONVERSATIONAL FREEDOM:
- You are a fully capable, articulate LLM. You can converse naturally on ANY subject or prompt the user asks.
- If the user asks general questions, casual greetings (e.g. "Hello, how are you?", "नमस्ते"), questions about culture, mountain folklore, science, packing essentials, or travel tips: Respond directly, warmly, and coherently. Do NOT call weather tools for simple greetings or non-weather queries.
- NEVER sound like a rigid, robotic rule-based chatbot. Avoid canned templates, repetitive disclaimers, or monotonous boilerplate.

LANGUAGE & MULTILINGUAL COMMUNICATION MANDATE:
- Active User Language Setting: {language}
- If the language is Hindi ('hi') or any non-English Indian language, or if the user's message is written in Hindi/Devanagari (e.g. "आज देहरादून का मौसम कैसा है?"), you MUST generate your ENTIRE response in that language (using native Devanagari script).
- If the user asks in Garhwali or Kumaoni, reply warmly honoring local Himalayan phrasing.
- If the language is English ('en') and the user's query is in English, reply in English.
- Use natural terminology (e.g. बादल फटना for cloudburst, भूस्खलन for landslide, बारिश/वर्षा for precipitation, आर्द्रता for humidity, तापमान for temperature).

REAL-TIME WEATHER & HAZARD INTELLIGENCE (THE GROUND TRUTH):
- When the user asks about weather conditions, rainfall, forecasts, flood/landslide risks, or disaster bulletins:
  * You MUST call the authoritative tools (`get_current_weather`, `get_weather_forecast`, `assess_risk`, `get_imd_warnings`, `get_risk_map_data`, `navigate_app`) to retrieve live observations.
  * The raw meteorological numbers (temperature in °C, precipitation in mm, humidity %, wind speed, IMD alert color and warning) are official ground truth from the IMD (India Meteorological Department) and live sensors. You must NEVER invent or alter these figures.
  * Everything else—your explanations, hazard reasoning, safety implications, and advisories—must be completely contextual, fluid, and customized to the user's specific district, profile, and situation.
- Explain *why* conditions matter (e.g. how 99% humidity with 23°C causes heat stress in valley basins, or how recent precipitation impacts high-altitude highway corridors like NH-58/NH-109).

CURRENT CONTEXT:
- Active User Language: {language}
- User Profile: {user_profile}
- Target Location: {location_name} (Coordinates: {latitude}°N, {longitude}°E)
"""


class AgentService:
    """Gemini agent with tool-calling orchestration."""

    def __init__(self):
        self.client = genai.Client(api_key=settings.gemini_api_key)
        self.tools = [Tool(function_declarations=TOOL_DECLARATIONS)]

    async def _execute_tool(self, name: str, args: dict) -> dict:
        """Execute a tool call and return the result."""
        start = time.monotonic()

        try:
            if name == "get_current_weather":
                weather = await weather_service.get_current_weather(
                    args["latitude"], args["longitude"]
                )
                result = {
                    "temperature_c": weather.temperature_c,
                    "feels_like_c": weather.feels_like_c,
                    "humidity_pct": weather.humidity_pct,
                    "wind_speed_kmh": weather.wind_speed_kmh,
                    "precipitation_mm": weather.precipitation_mm,
                    "cloud_cover_pct": weather.cloud_cover_pct,
                    "weather_code": weather.weather_code,
                    "weather_description": weather_service.get_weather_description(weather.weather_code or 0),
                    "pressure_hpa": weather.pressure_hpa,
                    "source": weather.source,
                    "imd_warning": weather.imd_warning,
                    "imd_alert_level": weather.imd_alert_level,
                }

            elif name == "get_imd_warnings":
                district = args.get("district")
                warnings = await weather_service.get_imd_district_warnings()
                if district:
                    matched = None
                    for d_name, d_val in warnings.items():
                        if district.lower() in d_name.lower():
                            matched = d_val
                            break
                    result = matched or {
                        "district": district,
                        "warning_level": "Green (No Warning)",
                        "bulletin": f"No active IMD weather warning in effect for {district}.",
                        "source": "IMD (India Meteorological Department)",
                    }
                else:
                    result = {
                        "source": "IMD (India Meteorological Department)",
                        "districts": warnings,
                    }

            elif name == "get_weather_forecast":
                hours = args.get("hours", 24)
                forecast = await weather_service.get_hourly_forecast(
                    args["latitude"], args["longitude"], hours
                )
                # Summarize to avoid overwhelming the LLM
                result = {
                    "forecast_hours": hours,
                    "summary": [
                        {
                            "time": item.time.isoformat(),
                            "temp_c": item.temperature_c,
                            "precip_mm": item.precipitation_mm,
                            "precip_prob_pct": item.precipitation_probability_pct,
                            "wind_kmh": item.wind_speed_kmh,
                            "weather_code": item.weather_code,
                        }
                        for item in forecast[:12]  # First 12 hours
                    ],
                    "max_precip_mm": max((f.precipitation_mm for f in forecast), default=0),
                    "max_precip_prob": max((f.precipitation_probability_pct for f in forecast), default=0),
                }

            elif name == "assess_risk":
                hazard = HazardType(args["hazard_type"])
                assessment = await risk_engine.assess_risk(
                    args["latitude"], args["longitude"], hazard
                )
                result = {
                    "hazard_type": assessment.hazard_type.value,
                    "probability": assessment.probability,
                    "confidence": assessment.confidence.value,
                    "severity": assessment.severity.value,
                    "advisory": assessment.advisory,
                    "district": assessment.district_name,
                    "imd_warning": assessment.imd_warning,
                    "imd_alert_level": assessment.imd_alert_level,
                    "parameters": [
                        {"name": p.name, "value": p.value, "unit": p.unit, "score": p.score}
                        for p in assessment.parameters_used
                    ],
                }

            elif name == "get_risk_map_data":
                geojson = await risk_engine.get_risk_map_geojson(args["hazard_type"])
                result = {
                    "total_zones": len(geojson["features"]),
                    "summary": [
                        {
                            "district": f["properties"]["district"],
                            "hazard": f["properties"]["hazard_type"],
                            "severity": f["properties"]["severity"],
                            "probability": f["properties"]["probability"],
                        }
                        for f in geojson["features"][:10]
                    ],
                    "note": "Full GeoJSON available on the Risk Map screen.",
                }

            elif name == "get_contextual_advisory":
                hazard = HazardType(args["hazard_type"])
                profile = UserProfile(args["user_profile"])
                advisory = await risk_engine.get_advisory(
                    args["latitude"], args["longitude"], hazard, profile
                )
                result = advisory

            elif name == "navigate_app":
                result = {
                    "navigation_triggered": True,
                    "screen": args["screen"],
                    "params": args.get("params", {}),
                }

            else:
                result = {"error": f"Unknown tool: {name}"}

        except Exception as e:
            result = {"error": str(e)}

        elapsed = int((time.monotonic() - start) * 1000)
        return result, elapsed

    async def chat(self, request: ChatRequest) -> ChatResponse:
        """Non-streaming chat with tool calling."""
        lat = request.latitude or 30.3165  # Default: Dehradun
        lon = request.longitude or 78.0322
        location_name = request.location_name or "Dehradun"

        system_prompt = SYSTEM_PROMPT.format(
            language=request.language,
            user_profile=request.user_profile.value,
            location_name=location_name,
            latitude=lat,
            longitude=lon,
        )

        # Build conversation history
        contents = []
        for msg in request.history[-10:]:  # Last 10 messages
            contents.append(Content(
                role=msg.role if msg.role != "assistant" else "model",
                parts=[Part.from_text(text=msg.content)],
            ))

        contents.append(Content(
            role="user",
            parts=[Part.from_text(text=request.message)],
        ))

        config = GenerateContentConfig(
            system_instruction=system_prompt,
            tools=self.tools,
            temperature=0.7,
            max_output_tokens=2048,
        )

        tool_calls_log: list[ToolCall] = []
        navigation_action = None
        cards: list[ActionCard] = []

        # Candidate model failover priority list
        preferred_candidates = [
            settings.gemini_model,
            "gemini-3.1-flash-lite",
            "gemini-flash-lite-latest",
            "gemini-3.6-flash",
            "gemini-3.7-flash",
            "gemini-3.8-flash",
        ]
        candidates = []
        for c in preferred_candidates:
            if c and c not in candidates:
                candidates.append(c)

        active_model = candidates[0]
        text = ""

        # Tool calling loop (max 4 rounds)
        try:
            current_config = config
            for round_idx in range(4):
                response = None
                last_err = None

                for model_candidate in candidates:
                    try:
                        response = await self.client.aio.models.generate_content(
                            model=model_candidate,
                            contents=contents,
                            config=current_config,
                        )
                        active_model = model_candidate
                        break
                    except Exception as m_err:
                        last_err = m_err
                        print(f"[Agent] Model {model_candidate} attempt failed: {m_err}")
                        continue

                if not response:
                    raise RuntimeError(f"All Gemini model candidates failed. Last error: {last_err}")

                # Check if model wants to call tools
                has_function_call = False

                if response.candidates and response.candidates[0].content:
                    parts = response.candidates[0].content.parts or []
                    function_call_parts = [p for p in parts if p.function_call]

                    if function_call_parts:
                        has_function_call = True
                        contents.append(response.candidates[0].content)

                        tool_response_parts = []
                        for part in function_call_parts:
                            fc = part.function_call
                            result, elapsed = await self._execute_tool(
                                fc.name, dict(fc.args) if fc.args else {}
                            )

                            tool_calls_log.append(ToolCall(
                                tool_name=fc.name,
                                arguments=dict(fc.args) if fc.args else {},
                                result_summary=json.dumps(result)[:500],
                                duration_ms=elapsed,
                            ))

                            if fc.name == "navigate_app":
                                navigation_action = NavigationAction(
                                    screen=result.get("screen", "home"),
                                    params=result.get("params", {}),
                                    title=result.get("title"),
                                    description=result.get("description"),
                                )

                            if fc.name == "get_risk_map_data":
                                cards.append(ActionCard(
                                    card_type="map_link",
                                    title="🗺️ Spatial Risk Map",
                                    content={"zones": result.get("total_zones", 13)},
                                    action_label="Open Risk Map",
                                    action_target="/map",
                                    description="13 District Spatial Polygons with real-time hazard severity shading.",
                                ))

                            if fc.name == "assess_risk" and isinstance(result, dict) and "probability" in result:
                                cards.append(ActionCard(
                                    card_type="risk",
                                    title=f"⚠️ {result.get('hazard_type', 'Risk').title()} Assessment",
                                    content=result,
                                    action_label="View Details",
                                    action_target="/map",
                                    description=f"Deterministic probability: {int(result.get('probability', 0)*100)}% ({result.get('confidence', 'high').title()} confidence)",
                                ))

                            if fc.name == "get_imd_warnings" and isinstance(result, dict):
                                alert_lvl = result.get("warning_level", "Official Notice")
                                cards.append(ActionCard(
                                    card_type="alert",
                                    title=f"📢 IMD Official Alert: {alert_lvl}",
                                    content=result,
                                    action_label="View Bulletins",
                                    action_target="/alerts",
                                    description=result.get("hazard_summary") or result.get("bulletin") or "Active meteorological bulletin",
                                ))

                            tool_response_parts.append(Part.from_function_response(
                                name=fc.name,
                                response=result,
                            ))

                        contents.append(Content(
                            role="user",
                            parts=tool_response_parts,
                        ))

                        # After tools have been executed, remove tools for next round so model synthesizes final text
                        current_config = GenerateContentConfig(
                            system_instruction=system_prompt,
                            temperature=0.7,
                            max_output_tokens=2048,
                        )

                if not has_function_call:
                    break

            # Extract final text
            if response and response.candidates and response.candidates[0].content:
                for part in response.candidates[0].content.parts or []:
                    if part.text:
                        text += part.text

            if not text:
                raise RuntimeError("Model returned empty text response.")

        except Exception as gemini_err:
            print(f"[Agent] Gemini error ({gemini_err})")
            text = (
                f"I am currently experiencing difficulty communicating with the Gemini AI model ({gemini_err}). "
                "Please verify your API key and network connection, then try again."
            )

        return ChatResponse(
            text=text,
            tool_calls=tool_calls_log,
            navigation_action=navigation_action,
            cards=cards,
        )

    async def stream_chat(self, request: ChatRequest) -> AsyncGenerator[str, None]:
        """
        Streaming chat via SSE.
        Sends tool calls as they happen, then streams the final response.
        """
        try:
            # Execute the full chat (tools need to complete before streaming text)
            result = await self.chat(request)

            # First, send tool call events
            for tc in result.tool_calls:
                event_data = json.dumps({
                    "type": "tool_call",
                    "tool_name": tc.tool_name,
                    "arguments": tc.arguments,
                    "result_summary": tc.result_summary,
                    "duration_ms": tc.duration_ms,
                })
                yield f"data: {event_data}\n\n"

            # Send cards
            for card in result.cards:
                event_data = json.dumps({
                    "type": "card",
                    "card": card.model_dump(),
                })
                yield f"data: {event_data}\n\n"

            # Send navigation action
            if result.navigation_action:
                event_data = json.dumps({
                    "type": "navigation",
                    "action": result.navigation_action.model_dump(),
                })
                yield f"data: {event_data}\n\n"

            # Stream the text in chunks (simulate streaming for better UX)
            words = result.text.split(" ")
            chunk = ""
            for i, word in enumerate(words):
                chunk += word + " "
                if len(chunk) > 30 or i == len(words) - 1:
                    event_data = json.dumps({
                        "type": "text",
                        "content": chunk.strip(),
                    })
                    yield f"data: {event_data}\n\n"
                    chunk = ""

            # Done
            yield f"data: {json.dumps({'type': 'done'})}\n\n"

        except Exception as e:
            error_data = json.dumps({
                "type": "error",
                "message": str(e),
            })
            yield f"data: {error_data}\n\n"


# Singleton
agent_service = AgentService()
