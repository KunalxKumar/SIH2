"""
WeatherGPT Backend — FastAPI Application
Weather decision-intelligence and disaster-management platform.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os
import sys

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

from server.core.config import settings
from server.core.database import init_db
from server.core.redis_client import init_redis, close_redis
from server.api import weather, risk, chat, voice, risk_map


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup
    await init_db()
    await init_redis()
    print("[WeatherGPT] Backend service started successfully")
    yield
    # Shutdown
    await close_redis()
    print("[WeatherGPT] Backend service stopped")


app = FastAPI(
    title="WeatherGPT API",
    description="Weather decision-intelligence and disaster-management platform",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://.*$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(weather.router, prefix="/api/v1/weather", tags=["Weather"])
app.include_router(risk.router, prefix="/api/v1/risk", tags=["Risk"])
app.include_router(risk_map.router, prefix="/api/v1/risk-map", tags=["Risk Map"])
app.include_router(chat.router, prefix="/api/v1/chat", tags=["Chat"])
app.include_router(voice.router, prefix="/api/v1/voice", tags=["Voice"])


@app.get("/api/v1/health")
async def health():
    return {"status": "ok", "service": "weathergpt"}
