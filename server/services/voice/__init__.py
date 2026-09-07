from server.services.voice.service import voice_module_service, VoiceModuleService
from server.services.voice.dialect_detector import detect_dialect_and_language, LANGUAGE_REGISTRY

__all__ = [
    "voice_module_service",
    "VoiceModuleService",
    "detect_dialect_and_language",
    "LANGUAGE_REGISTRY",
]
