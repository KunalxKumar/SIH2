"""
OpenAI Whisper STT Provider.
Cloud transcription using OpenAI's whisper-1 API endpoint.
"""

from typing import Optional
import httpx
from server.services.voice.stt.base import BaseSTTProvider, STTResult
from server.core.config import settings


class OpenAIWhisperProvider(BaseSTTProvider):
    """OpenAI Cloud Whisper STT Provider."""

    def __init__(self):
        self.api_key = settings.openai_api_key
        self.endpoint = "https://api.openai.com/v1/audio/transcriptions"
        self.model = "whisper-1"

    async def transcribe(
        self,
        audio_bytes: bytes,
        language_hint: Optional[str] = None,
    ) -> STTResult:
        if not self.api_key:
            raise ValueError("OpenAI API key not configured. Set OPENAI_API_KEY in .env.")

        target_lang = None
        if language_hint:
            clean = language_hint.lower().strip()
            if clean in ("hi", "en", "mr", "bn", "ta", "te", "gu", "ur", "pa", "ne"):
                target_lang = clean

        files = {
            "file": ("audio.wav", audio_bytes, "audio/wav"),
        }
        data = {
            "model": self.model,
            "response_format": "verbose_json",
        }
        if target_lang:
            data["language"] = target_lang

        headers = {
            "Authorization": f"Bearer {self.api_key}",
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(self.endpoint, headers=headers, data=data, files=files)
            resp.raise_for_status()
            result = resp.json()

            transcription = str(result.get("text", "")).strip()
            detected_lang = str(result.get("language", target_lang or "hi"))

            return STTResult(
                transcription=transcription,
                detected_language=detected_lang,
                language_probability=0.95,
            )
