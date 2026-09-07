"""
Voice API — Modular Speech-to-Text, Dialect Detection & Neural Text-to-Speech.
"""

import os
from typing import Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, UploadFile, File, Response, HTTPException
from server.services.voice.service import voice_module_service

router = APIRouter()

MAX_AUDIO_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB
ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".ogg", ".webm", ".m4a", ".flac", ".aac", ".bin"}


def validate_audio_file(audio: UploadFile):
    """Enforce file type and extension security controls."""
    if not audio:
        raise HTTPException(status_code=400, detail="Audio file is required")
    if audio.filename:
        ext = os.path.splitext(audio.filename.lower())[1]
        if ext and ext not in ALLOWED_AUDIO_EXTENSIONS:
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported audio format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_AUDIO_EXTENSIONS))}",
            )


class SynthesizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000)
    language: Optional[str] = Field("hi", max_length=10)
    voice: Optional[str] = Field(None, max_length=100)


@router.post("/detect-language")
async def detect_language(audio: UploadFile = File(...)):
    """
    Process voice audio for speech recognition and regional dialect detection.
    Powered by standalone Local Whisper + Himalayan dialect classifier.
    """
    validate_audio_file(audio)
    result = await voice_module_service.detect_language(audio)
    return result


@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: Optional[str] = None,
):
    """
    Transcribe audio for chat dictation with optional dialect hint.
    Returns {'transcription': str, 'language_code': str, 'language_name': str}
    """
    validate_audio_file(audio)
    result = await voice_module_service.transcribe_audio(audio, language_hint=language)
    return result


@router.post("/synthesize")
async def synthesize_speech(request: SynthesizeRequest):
    """
    Text-to-Speech synthesis for natural Indian language responses and advisories.
    Returns an MP3 audio binary stream.
    """
    if not request.text or not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    audio_bytes, mime_type = await voice_module_service.synthesize_speech(
        text=request.text,
        language=request.language or "hi",
        voice_override=request.voice,
    )

    if not audio_bytes:
        raise HTTPException(status_code=500, detail="Voice synthesis failed")

    return Response(
        content=audio_bytes,
        media_type=mime_type,
        headers={
            "Content-Disposition": "inline; filename=speech.mp3",
            "Cache-Control": "public, max-age=3600",
        },
    )


@router.get("/status")
async def voice_status():
    """Diagnostic info on active STT & TTS voice engines."""
    return voice_module_service.get_status()
