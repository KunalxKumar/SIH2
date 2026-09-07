"""
Voice Service — Separate Voice Module AI Adapter.
Provides full backward-compatibility with existing platform interfaces while
delegating all Speech-to-Text, Dialect Detection, and Text-to-Speech operations
to the standalone Voice Module (faster-whisper + edge-tts).
Gemini voice calls have been completely replaced.
"""

from typing import Optional
from fastapi import UploadFile

from server.models.schemas import VoiceOnboardingResponse
from server.services.voice.service import voice_module_service, VoiceModuleService
from server.services.voice.dialect_detector import LANGUAGE_REGISTRY as LANGUAGE_MAP


class VoiceService:
    """Compatibility adapter for the new Voice Module."""

    def __init__(self):
        self._module = voice_module_service

    async def detect_language(self, audio: UploadFile) -> VoiceOnboardingResponse:
        return await self._module.detect_language(audio)

    async def transcribe_audio(
        self,
        audio: UploadFile,
        language_hint: Optional[str] = None,
    ) -> dict:
        return await self._module.transcribe_audio(audio, language_hint=language_hint)

    async def synthesize_speech(
        self,
        text: str,
        language: str = "hi",
        voice_override: Optional[str] = None,
    ) -> tuple[bytes, str]:
        return await self._module.synthesize_speech(text, language, voice_override)


# Singleton
voice_service = VoiceService()
