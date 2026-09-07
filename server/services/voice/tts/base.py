"""
Base interface for Text-to-Speech (TTS) providers.
"""

from abc import ABC, abstractmethod
from typing import Optional


class BaseTTSProvider(ABC):
    """Abstract interface for Text-to-Speech synthesis."""

    @abstractmethod
    async def synthesize(
        self,
        text: str,
        language: str = "hi",
        voice_override: Optional[str] = None,
    ) -> tuple[bytes, str]:
        """
        Synthesize text into speech audio bytes.
        Returns: (audio_bytes, mime_type) e.g. (b'...', 'audio/mpeg')
        """
        pass
