"""
Voice onboarding API — Language detection from audio.
"""

from fastapi import APIRouter, UploadFile, File
from server.services.voice_service import voice_service

router = APIRouter()


@router.post("/detect-language")
async def detect_language(audio: UploadFile = File(...)):
    """
    Process voice audio for language detection.
    Sends audio to Gemini for transcription + language identification.
    Returns detected language, transcription, and a greeting.
    """
    result = await voice_service.detect_language(audio)
    return result


from typing import Optional


@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: Optional[str] = None,
):
    """
    Transcribe audio for chat dictation with optional dialect hint.
    Returns {'transcription': str, 'language_code': str, 'language_name': str}
    """
    result = await voice_service.transcribe_audio(audio, language_hint=language)
    return result


