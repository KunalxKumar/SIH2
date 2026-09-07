"""
Base class and data contracts for Speech-to-Text (STT) providers.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional


@dataclass
class STTResult:
    transcription: str
    detected_language: str
    language_probability: float


class BaseSTTProvider(ABC):
    """Abstract interface for Speech-to-Text providers."""

    @abstractmethod
    async def transcribe(
        self,
        audio_bytes: bytes,
        language_hint: Optional[str] = None,
    ) -> STTResult:
        """
        Transcribe audio bytes to text and identify language.
        """
        pass
