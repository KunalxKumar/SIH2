"""
Application configuration loaded from environment variables.
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # API Keys & Models
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"

    # Voice AI Module (Dedicated Speech-to-Text & Text-to-Speech)
    voice_stt_provider: str = "local_whisper"  # "local_whisper" | "groq_whisper" | "openai_whisper"
    whisper_model_size: str = "tiny"           # "tiny" | "base" | "small" | "medium"
    whisper_device: str = "cpu"                # "cpu" | "cuda" | "auto"
    whisper_compute_type: str = "int8"         # "int8" | "float16" | "default"
    groq_api_key: str = ""
    openai_api_key: str = ""
    voice_tts_provider: str = "edge_tts"       # "edge_tts" | "openai_tts"
    tts_voice_hi: str = "hi-IN-SwaraNeural"
    tts_voice_en: str = "en-IN-NeerjaExpressiveNeural"
    tts_voice_mr: str = "mr-IN-AarohiNeural"
    tts_voice_bn: str = "bn-IN-TanishaaNeural"

    # Database
    database_url: str = "postgresql+asyncpg://weathergpt:weathergpt_dev@localhost:5432/weathergpt"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # Open-Meteo
    open_meteo_base_url: str = "https://api.open-meteo.com/v1"

    # App
    app_env: str = "development"
    app_port: int = 8000
    cors_origins: str = "http://localhost:3000"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]

    def get_gemini_api_key(self) -> str:
        """Dynamically retrieve Gemini API key from environment or .env."""
        import os
        from dotenv import dotenv_values
        key = os.environ.get("GEMINI_API_KEY", "").strip()
        if key:
            return key
        vals = dotenv_values(".env")
        key = (vals.get("GEMINI_API_KEY") or "").strip()
        if key:
            return key
        return self.gemini_api_key.strip()

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
