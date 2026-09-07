"""
Gemini Multimodal STT Provider.
Ported and adapted from weathergpt1 to provide robust, zero-configuration cloud STT
using the already-configured Gemini API key.
"""

import base64
import json
import subprocess
from typing import Optional
from google import genai
from google.genai.types import Content, Part, GenerateContentConfig

from server.services.voice.stt.base import BaseSTTProvider, STTResult
from server.core.config import settings


def transcode_to_pcm16_wav(audio_bytes: bytes) -> tuple[bytes, str]:
    """
    Transcode browser-recorded audio (WebM Opus, OGG, MP4) into standard 16kHz mono Linear PCM WAV.
    Falls back to original bytes if ffmpeg is unavailable.
    """
    if audio_bytes.startswith(b"RIFF") and len(audio_bytes) > 44:
        return audio_bytes, "audio/wav"

    try:
        p = subprocess.Popen(
            ['ffmpeg', '-y', '-i', 'pipe:0', '-ar', '16000', '-ac', '1', '-f', 'wav', 'pipe:1'],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        wav_bytes, _ = p.communicate(input=audio_bytes, timeout=4)
        if p.returncode == 0 and len(wav_bytes) > 44:
            return wav_bytes, "audio/wav"
    except Exception:
        pass

    if audio_bytes.startswith(b"OggS"):
        return audio_bytes, "audio/ogg"
    if audio_bytes.startswith(b"ID3") or audio_bytes.startswith(b"\xff\xfb"):
        return audio_bytes, "audio/mpeg"
    return audio_bytes, "audio/webm"


PROMPT = """You are an expert computational speech-to-text transcriber for Indian regional languages and Himalayan dialects (Hindi, Garhwali, Kumaoni, Nepali, Punjabi, Marathi, Bengali, Tamil, Telugu, English, etc.).
Listen to this audio recording carefully and transcribe it with high fidelity.

Return ONLY a valid JSON object:
{
  "transcription": "<Accurate transcribed text in native script, e.g. Devanagari for Hindi/Pahadi/Marathi>",
  "language_code": "<'hi' | 'garh' | 'kuma' | 'ne' | 'en' | 'mr' | 'pa' | 'bn' | 'ta' | 'te' | 'gu'>",
  "confidence": <float from 0.0 to 1.0>
}
"""


class GeminiSTTProvider(BaseSTTProvider):
    """Gemini Multimodal Cloud Speech-to-Text provider."""

    def __init__(self):
        self.api_key = settings.get_gemini_api_key()
        self.client = genai.Client(api_key=self.api_key)

    async def transcribe(
        self,
        audio_bytes: bytes,
        language_hint: Optional[str] = None,
    ) -> STTResult:
        if not self.api_key:
            raise ValueError("Gemini API key not configured for voice transcription.")

        processed_bytes, mime_type = transcode_to_pcm16_wav(audio_bytes)
        audio_b64 = base64.b64encode(processed_bytes).decode("utf-8")

        candidates = [
            settings.gemini_model,
            "gemini-3.7-flash",
            "gemini-3.5-flash",
            "gemini-3.5-flash-lite",
        ]

        last_err = None
        for model_cand in candidates:
            try:
                client = genai.Client(api_key=settings.get_gemini_api_key())
                response = await client.aio.models.generate_content(
                    model=model_cand,
                    contents=[
                        Content(role="user", parts=[
                            Part.from_text(text=PROMPT),
                            Part(inline_data={"mime_type": mime_type, "data": audio_b64}),
                        ])
                    ],
                    config=GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.1,
                        max_output_tokens=300,
                    ),
                )
                if response and response.text:
                    clean_text = response.text.strip()
                    if "```" in clean_text:
                        clean_text = clean_text.split("```")[1]
                        if clean_text.startswith("json"):
                            clean_text = clean_text[4:]
                        clean_text = clean_text.strip()
                    data = json.loads(clean_text)
                    return STTResult(
                        transcription=data.get("transcription", "").strip(),
                        detected_language=data.get("language_code", "hi"),
                        language_probability=float(data.get("confidence", 0.9)),
                    )
            except Exception as e:
                last_err = e
                continue

        raise RuntimeError(f"Gemini STT failed on all model candidates: {last_err}")
