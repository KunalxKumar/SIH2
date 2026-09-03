"""
Application configuration loaded from environment variables.
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # API Keys & Models
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite"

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

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
