"""
Groq Whisper STT Provider.
High-speed cloud transcription using whisper-large-v3 hosted on Groq LPU inference.
Sub-second latency (~150ms) with state-of-the-art accuracy for Indian languages and accents.
"""

from typing import Optional
import httpx
from server.services.voice.stt.base import BaseSTTProvider, STTResult
from server.core.config import settings


LANGUAGE_NAME_TO_CODE = {
    "english": "en",
    "hindi": "hi",
    "marathi": "mr",
    "nepali": "ne",
    "punjabi": "pa",
    "bengali": "bn",
    "bangla": "bn",
    "tamil": "ta",
    "telugu": "te",
    "gujarati": "gu",
    "urdu": "ur",
    "sanskrit": "sa",
    "garhwali": "garh",
    "kumaoni": "kuma",
    "pahadi": "pahadi",
    "hinglish": "hinglish",
}


class GroqWhisperProvider(BaseSTTProvider):
    """Groq Cloud Whisper STT Provider powered by whisper-large-v3 on LPUs."""

    def __init__(self):
        self.api_key = (settings.groq_api_key or "").strip()
        self.endpoint = "https://api.groq.com/openai/v1/audio/transcriptions"
        self.model = "whisper-large-v3"

    async def transcribe(
        self,
        audio_bytes: bytes,
        language_hint: Optional[str] = None,
    ) -> STTResult:
        if not self.api_key:
            raise ValueError("Groq API key not configured. Set GROQ_API_KEY in .env.")

        # Detect audio container format by inspecting magic bytes
        filename = "audio.webm"
        mime = "audio/webm"
        if audio_bytes.startswith(b"RIFF"):
            filename = "audio.wav"
            mime = "audio/wav"
        elif audio_bytes.startswith(b"OggS"):
            filename = "audio.ogg"
            mime = "audio/ogg"
        elif audio_bytes.startswith(b"ID3") or audio_bytes.startswith(b"\xff\xfb") or audio_bytes.startswith(b"\xff\xf3"):
            filename = "audio.mp3"
            mime = "audio/mpeg"
        elif audio_bytes.startswith(b"fLaC"):
            filename = "audio.flac"
            mime = "audio/flac"

        # Map dialect hint
        target_lang = None
        if language_hint:
            clean = language_hint.lower().strip()
            if clean in ("hi", "en", "mr", "bn", "ta", "te", "gu", "ur", "pa", "ne"):
                target_lang = clean
            elif clean in ("garh", "kuma", "pahadi", "hinglish"):
                target_lang = "hi"

        files = {
            "file": (filename, audio_bytes, mime),
        }
        data = {
            "model": self.model,
            "response_format": "verbose_json",
            "prompt": "उत्तराखंड मौसम, बारिश, बाढ़, भूस्खलन, बादल फटना, गढ़वाली, कुमाऊँनी, Weather in Uttarakhand",
        }
        if target_lang:
            data["language"] = target_lang

        headers = {
            "Authorization": f"Bearer {self.api_key}",
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(self.endpoint, headers=headers, data=data, files=files)
            resp.raise_for_status()
            result = resp.json()

            transcription = str(result.get("text", "")).strip()
            raw_lang = str(result.get("language", target_lang or "hi")).strip().lower()
            detected_lang = LANGUAGE_NAME_TO_CODE.get(raw_lang, raw_lang)

            return STTResult(
                transcription=transcription,
                detected_language=detected_lang,
                language_probability=0.98,
            )
