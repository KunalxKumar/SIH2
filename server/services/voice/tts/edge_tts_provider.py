"""
Edge TTS Provider — High-fidelity neural voice synthesis with automatic failover.
Supports authentic Indian accents and regional languages without API keys or costs.
Includes gTTS fallback if network socket issues occur with Edge servers.
"""

import io
import re
import asyncio
from typing import Optional
import edge_tts
from server.services.voice.tts.base import BaseTTSProvider
from server.core.config import settings

# Mapping language codes to authentic neural voices
LANGUAGE_VOICE_MAP: dict[str, str] = {
    "hi": settings.tts_voice_hi or "hi-IN-SwaraNeural",
    "garh": settings.tts_voice_hi or "hi-IN-SwaraNeural",
    "kuma": settings.tts_voice_hi or "hi-IN-SwaraNeural",
    "pahadi": settings.tts_voice_hi or "hi-IN-SwaraNeural",
    "hinglish": settings.tts_voice_en or "en-IN-NeerjaExpressiveNeural",
    "en": settings.tts_voice_en or "en-IN-NeerjaExpressiveNeural",
    "mr": settings.tts_voice_mr or "mr-IN-AarohiNeural",
    "bn": settings.tts_voice_bn or "bn-IN-TanishaaNeural",
    "gu": "gu-IN-DhwaniNeural",
    "ta": "ta-IN-PallaviNeural",
    "te": "te-IN-ShrutiNeural",
    "pa": "pa-IN-OjasNeural",
    "ur": "ur-IN-GulNeural",
}

GTTS_LANG_MAP: dict[str, str] = {
    "hi": "hi",
    "garh": "hi",
    "kuma": "hi",
    "pahadi": "hi",
    "hinglish": "hi",
    "en": "en",
    "mr": "mr",
    "bn": "bn",
    "gu": "gu",
    "ta": "ta",
    "te": "te",
    "pa": "pa",
    "ur": "ur",
}


def clean_markdown_for_speech(text: str) -> str:
    """Strip markdown formatting, emojis, and urls so speech output sounds natural."""
    # Remove markdown links [text](url) -> text
    cleaned = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
    # Remove bold, italics, code
    cleaned = re.sub(r'[*_`#~>]', '', cleaned)
    # Remove URLs
    cleaned = re.sub(r'https?://\S+', '', cleaned)
    # Remove excessive whitespace
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned


class EdgeTTSProvider(BaseTTSProvider):
    """Microsoft Edge neural Text-to-Speech provider with resilient gTTS failover."""

    def _synthesize_gtts(self, text: str, lang_code: str) -> bytes:
        """Synchronous gTTS synthesis fallback."""
        try:
            from gtts import gTTS
            tts = gTTS(text=text, lang=lang_code, slow=False)
            fp = io.BytesIO()
            tts.write_to_fp(fp)
            return fp.getvalue()
        except Exception as e:
            print(f"[EdgeTTS] gTTS fallback notice: {e}")
            return b""

    async def synthesize(
        self,
        text: str,
        language: str = "hi",
        voice_override: Optional[str] = None,
    ) -> tuple[bytes, str]:
        clean_text = clean_markdown_for_speech(text)
        if not clean_text:
            return b"", "audio/mpeg"

        if len(clean_text) > 1500:
            clean_text = clean_text[:1500] + "..."

        voice = voice_override or LANGUAGE_VOICE_MAP.get(language.lower(), LANGUAGE_VOICE_MAP["hi"])

        # Try Edge-TTS with 2 attempts
        for attempt in range(2):
            try:
                communicate = edge_tts.Communicate(clean_text, voice)
                mp3_buffer = io.BytesIO()
                async for chunk in communicate.stream():
                    if chunk["type"] == "audio":
                        mp3_buffer.write(chunk["data"])

                audio_bytes = mp3_buffer.getvalue()
                if len(audio_bytes) > 100:
                    return audio_bytes, "audio/mpeg"
            except Exception as e:
                if attempt == 0:
                    await asyncio.sleep(0.3)
                else:
                    print(f"[EdgeTTS] Edge TTS attempt {attempt + 1} notice: {e}")

        # Fallback to gTTS
        lang_code = GTTS_LANG_MAP.get(language.lower(), "hi")
        fallback_bytes = await asyncio.to_thread(self._synthesize_gtts, clean_text, lang_code)
        if fallback_bytes:
            print("[EdgeTTS] Successfully delivered audio via gTTS fallback.")
            return fallback_bytes, "audio/mpeg"

        return b"", "audio/mpeg"
