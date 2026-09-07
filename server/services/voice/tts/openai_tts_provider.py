"""
OpenAI TTS Provider.
Uses OpenAI's official text-to-speech API (tts-1 / tts-1-hd).
"""

from typing import Optional
import httpx
from server.services.voice.tts.base import BaseTTSProvider
from server.core.config import settings


class OpenAITTSProvider(BaseTTSProvider):
    """OpenAI TTS Cloud Provider."""

    def __init__(self):
        self.api_key = settings.openai_api_key
        self.endpoint = "https://api.openai.com/v1/audio/speech"
        self.model = "tts-1"
        self.default_voice = "nova"

    async def synthesize(
        self,
        text: str,
        language: str = "hi",
        voice_override: Optional[str] = None,
    ) -> tuple[bytes, str]:
        if not self.api_key:
            raise ValueError("OpenAI API key not configured. Set OPENAI_API_KEY in .env.")

        voice = voice_override or self.default_voice

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self.model,
            "input": text[:1500],
            "voice": voice,
            "response_format": "mp3",
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(self.endpoint, headers=headers, json=payload)
            resp.raise_for_status()
            return resp.content, "audio/mpeg"
