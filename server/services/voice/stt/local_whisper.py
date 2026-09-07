"""
Local Whisper STT Provider using faster-whisper.
Runs 100% locally and offline on CPU or GPU with CTranslate2 optimization.
Zero cloud API dependencies or cost.
"""

import os
import io
import asyncio
import subprocess
from typing import Optional
from server.services.voice.stt.base import BaseSTTProvider, STTResult
from server.core.config import settings

# Suppress HuggingFace hub symlink warnings on Windows
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"


def transcode_to_wav(audio_bytes: bytes) -> bytes:
    """
    Transcode browser-recorded audio (WebM Opus, OGG, MP4) into standard 16kHz mono Linear PCM WAV.
    """
    if audio_bytes.startswith(b"RIFF") and len(audio_bytes) > 44:
        return audio_bytes

    try:
        p = subprocess.Popen(
            ['ffmpeg', '-y', '-i', 'pipe:0', '-ar', '16000', '-ac', '1', '-f', 'wav', 'pipe:1'],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        wav_bytes, _ = p.communicate(input=audio_bytes, timeout=10)
        if p.returncode == 0 and len(wav_bytes) > 44:
            return wav_bytes
    except Exception as e:
        print(f"[LocalWhisper] FFmpeg conversion notice: {e}")
    return audio_bytes


class LocalWhisperProvider(BaseSTTProvider):
    """Local offline Whisper STT provider using faster-whisper."""

    def __init__(self):
        self._model = None
        self._lock = asyncio.Lock()
        self.model_size = settings.whisper_model_size or "tiny"
        self.device = settings.whisper_device or "cpu"
        self.compute_type = settings.whisper_compute_type or "int8"

    def _load_model(self):
        """Load faster-whisper model (lazy initialized)."""
        if self._model is None:
            try:
                from faster_whisper import WhisperModel
                print(f"[LocalWhisper] Loading '{self.model_size}' model on {self.device} ({self.compute_type})...")
                self._model = WhisperModel(
                    self.model_size,
                    device=self.device,
                    compute_type=self.compute_type,
                )
                print(f"[LocalWhisper] Model '{self.model_size}' ready.")
            except Exception as e:
                print(f"[LocalWhisper] Failed to load WhisperModel: {e}")
                raise

    def _sync_transcribe(self, audio_bytes: bytes, language_hint: Optional[str] = None) -> STTResult:
        """Run synchronous transcription inside a thread."""
        self._load_model()

        # Convert to 16kHz WAV for maximum compatibility
        processed_bytes = transcode_to_wav(audio_bytes)
        audio_stream = io.BytesIO(processed_bytes)

        # Mapping dialect hints to ISO-639-1 for Whisper
        whisper_lang = None
        if language_hint:
            clean_hint = language_hint.lower().strip()
            if clean_hint in ("garh", "kuma", "pahadi", "hinglish"):
                whisper_lang = "hi"
            elif clean_hint in ("hi", "en", "mr", "bn", "ta", "te", "gu", "ur", "pa", "ne", "sa"):
                whisper_lang = clean_hint

        segments, info = self._model.transcribe(
            audio_stream,
            beam_size=5,
            language=whisper_lang,
            initial_prompt="उत्तराखंड मौसम, बारिश, बादल फटना, भूस्खलन, गढ़वाली, कुमाऊँनी, नदी जलस्तर",
            vad_filter=True,
        )

        transcription_parts = [segment.text.strip() for segment in segments]
        transcription = " ".join(filter(bool, transcription_parts)).strip()

        detected_lang = info.language or (whisper_lang or "hi")
        lang_prob = float(info.language_probability or 0.85)

        return STTResult(
            transcription=transcription,
            detected_language=detected_lang,
            language_probability=lang_prob,
        )

    async def transcribe(
        self,
        audio_bytes: bytes,
        language_hint: Optional[str] = None,
    ) -> STTResult:
        """Asynchronous wrapper that runs the inference in a worker thread."""
        async with self._lock:
            return await asyncio.to_thread(self._sync_transcribe, audio_bytes, language_hint)
