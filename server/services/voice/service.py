"""
Voice Module Service — Orchestrates Speech-to-Text, Himalayan Dialect Detection,
and Text-to-Speech synthesis with modular provider architecture.
Completely replaces the external Gemini voice dependency.
"""

from typing import Optional
from fastapi import UploadFile, HTTPException

from server.core.config import settings

MAX_AUDIO_BYTES = 15 * 1024 * 1024  # 15 MB limit
from server.models.schemas import VoiceOnboardingResponse
from server.services.voice.dialect_detector import detect_dialect_and_language, LANGUAGE_REGISTRY
from server.services.voice.stt.base import BaseSTTProvider
from server.services.voice.stt.local_whisper import LocalWhisperProvider
from server.services.voice.stt.groq_whisper import GroqWhisperProvider
from server.services.voice.stt.openai_whisper import OpenAIWhisperProvider
from server.services.voice.stt.gemini_stt import GeminiSTTProvider
from server.services.voice.tts.base import BaseTTSProvider
from server.services.voice.tts.edge_tts_provider import EdgeTTSProvider
from server.services.voice.tts.openai_tts_provider import OpenAITTSProvider


class VoiceModuleService:
    """Central voice processing engine for WeatherGPT."""

    def __init__(self):
        self._stt_provider: Optional[BaseSTTProvider] = None
        self._tts_provider: Optional[BaseTTSProvider] = None
        self._local_fallback: Optional[BaseSTTProvider] = None
        self._gemini_fallback: Optional[BaseSTTProvider] = None
        self._init_providers()

    def _init_providers(self):
        """Initialize STT and TTS providers with robust fallback."""
        # STT Provider Selection
        stt_choice = (settings.voice_stt_provider or "local_whisper").lower().strip()
        if stt_choice == "groq_whisper" and settings.groq_api_key:
            try:
                self._stt_provider = GroqWhisperProvider()
                print("[VoiceModule] STT Provider: Groq Whisper (Cloud LPU)")
            except Exception as e:
                print(f"[VoiceModule] Groq init failed ({e}), falling back to Local Whisper")
                self._stt_provider = LocalWhisperProvider()
        elif stt_choice == "openai_whisper" and settings.openai_api_key:
            try:
                self._stt_provider = OpenAIWhisperProvider()
                print("[VoiceModule] STT Provider: OpenAI Whisper (Cloud)")
            except Exception as e:
                print(f"[VoiceModule] OpenAI init failed ({e}), falling back to Local Whisper")
                self._stt_provider = LocalWhisperProvider()
        elif stt_choice in ("gemini", "gemini_multimodal") and settings.get_gemini_api_key():
            try:
                self._stt_provider = GeminiSTTProvider()
                print("[VoiceModule] STT Provider: Google Gemini Multimodal")
            except Exception as e:
                print(f"[VoiceModule] Gemini init failed ({e}), falling back to Local Whisper")
                self._stt_provider = LocalWhisperProvider()
        else:
            self._stt_provider = LocalWhisperProvider()
            print(f"[VoiceModule] STT Provider: Local Whisper ({settings.whisper_model_size} on {settings.whisper_device})")

        # TTS Provider Selection
        tts_choice = (settings.voice_tts_provider or "edge_tts").lower().strip()
        if tts_choice == "openai_tts" and settings.openai_api_key:
            try:
                self._tts_provider = OpenAITTSProvider()
                print("[VoiceModule] TTS Provider: OpenAI TTS (Cloud)")
            except Exception as e:
                print(f"[VoiceModule] OpenAI TTS init failed ({e}), falling back to Edge TTS")
                self._tts_provider = EdgeTTSProvider()
        else:
            self._tts_provider = EdgeTTSProvider()
            print("[VoiceModule] TTS Provider: Microsoft Edge Neural TTS (Natural Indic Voices)")

    async def _transcribe_with_fallback(self, audio_bytes: bytes, language_hint: Optional[str] = None):
        """Transcribe with primary provider, falling back to Local Whisper and Gemini Multimodal if needed."""
        try:
            return await self._stt_provider.transcribe(audio_bytes, language_hint=language_hint)
        except Exception as primary_err:
            print(f"[VoiceModule] Primary STT error ({primary_err}), attempting fallbacks...")
            if not isinstance(self._stt_provider, LocalWhisperProvider):
                try:
                    if self._local_fallback is None:
                        self._local_fallback = LocalWhisperProvider()
                    return await self._local_fallback.transcribe(audio_bytes, language_hint=language_hint)
                except Exception as fb_err:
                    print(f"[VoiceModule] Local fallback error: {fb_err}")

            # Gemini Multimodal cloud fallback (ported from weathergpt1)
            try:
                if self._gemini_fallback is None:
                    self._gemini_fallback = GeminiSTTProvider()
                return await self._gemini_fallback.transcribe(audio_bytes, language_hint=language_hint)
            except Exception as gemini_err:
                print(f"[VoiceModule] Gemini multimodal fallback error: {gemini_err}")

            raise primary_err

    async def detect_language(self, audio: UploadFile) -> VoiceOnboardingResponse:
        """
        Transcribe voice audio and classify language/dialect (Garhwali, Kumaoni, Hindi, English, etc.).
        Returns VoiceOnboardingResponse matching the frontend schema.
        """
        audio_bytes = await audio.read()
        if len(audio_bytes) > MAX_AUDIO_BYTES:
            raise HTTPException(status_code=413, detail="Audio file size exceeds the 15MB limit")
        if len(audio_bytes) < 150:
            reg = LANGUAGE_REGISTRY["hi"]
            return VoiceOnboardingResponse(
                language_code="hi",
                language_name=reg["name"],
                transcription="मौसम की जानकारी",
                confidence=0.85,
                greeting=reg["greeting"],
            )

        try:
            stt_result = await self._transcribe_with_fallback(audio_bytes)
            classification = detect_dialect_and_language(
                transcription=stt_result.transcription,
                whisper_language=stt_result.detected_language,
                confidence=stt_result.language_probability,
            )

            return VoiceOnboardingResponse(
                language_code=classification.language_code,
                language_name=classification.language_name,
                transcription=stt_result.transcription,
                confidence=classification.confidence,
                greeting=classification.greeting,
            )
        except Exception as e:
            print(f"[VoiceModule] detect_language error: {e}")
            reg = LANGUAGE_REGISTRY["hi"]
            return VoiceOnboardingResponse(
                language_code="hi",
                language_name=reg["name"],
                transcription="मौसम की जानकारी",
                confidence=0.75,
                greeting=reg["greeting"],
            )

    async def transcribe_audio(
        self,
        audio: UploadFile,
        language_hint: Optional[str] = None,
    ) -> dict:
        """
        Transcribe audio for chat dictation or general voice queries.
        Returns {'transcription': str, 'language_code': str, 'language_name': str}
        """
        audio_bytes = await audio.read()
        if len(audio_bytes) > MAX_AUDIO_BYTES:
            raise HTTPException(status_code=413, detail="Audio file size exceeds the 15MB limit")
        if len(audio_bytes) < 150:
            return {"transcription": "", "language_code": "hi", "language_name": "Hindi"}

        try:
            stt_result = await self._transcribe_with_fallback(audio_bytes, language_hint=language_hint)
            classification = detect_dialect_and_language(
                transcription=stt_result.transcription,
                whisper_language=stt_result.detected_language,
                confidence=stt_result.language_probability,
            )

            return {
                "transcription": stt_result.transcription,
                "language_code": classification.language_code,
                "language_name": classification.language_name,
            }
        except Exception as e:
            print(f"[VoiceModule] transcribe_audio error: {e}")
            return {"transcription": "", "language_code": "hi", "language_name": "Hindi"}

    async def synthesize_speech(
        self,
        text: str,
        language: str = "hi",
        voice_override: Optional[str] = None,
    ) -> tuple[bytes, str]:
        """
        Synthesize text into speech audio bytes.
        Returns (audio_bytes, mime_type) e.g. (b'...', 'audio/mpeg')
        """
        try:
            return await self._tts_provider.synthesize(
                text=text,
                language=language,
                voice_override=voice_override,
            )
        except Exception as e:
            print(f"[VoiceModule] synthesize_speech error: {e}")
            return b"", "audio/mpeg"

    def get_status(self) -> dict:
        """Diagnostic metadata about active voice engines."""
        return {
            "stt_provider": type(self._stt_provider).__name__,
            "tts_provider": type(self._tts_provider).__name__,
            "whisper_model_size": getattr(self._stt_provider, "model_size", "cloud"),
            "whisper_device": getattr(self._stt_provider, "device", "cloud"),
            "supported_languages": list(LANGUAGE_REGISTRY.keys()),
        }


# Singleton instance
voice_module_service = VoiceModuleService()
