"""
Dialect & Language Detector — Specialized linguistic classifier.
Analyzes transcribed text and Whisper language tags to accurately classify
Himalayan regional dialects (Garhwali, Kumaoni, Pahadi) and Pan-India languages
without relying on external LLMs.
"""

import re
from typing import NamedTuple


class DialectClassification(NamedTuple):
    language_code: str
    language_name: str
    confidence: float
    greeting: str


# Dialect greetings and canonical names
LANGUAGE_REGISTRY: dict[str, dict] = {
    "garh": {
        "name": "Garhwali (गढ़वाली)",
        "greeting": "नमस्कार! मैं WeatherGPT छौं, उत्तराखंड मौसम एवं आपदा सतर्कता सहायक।",
    },
    "kuma": {
        "name": "Kumaoni (कुमाऊँनी)",
        "greeting": "पैलाग! मैं WeatherGPT छू, उत्तराखंड मौसम एवं आपदा सतर्कता सहायक।",
    },
    "hi": {
        "name": "Hindi (हिन्दी)",
        "greeting": "नमस्ते! मैं WeatherGPT हूँ, आपका मौसम एवं आपदा सतर्कता सहायक।",
    },
    "pahadi": {
        "name": "Pahadi Hindi (पहाड़ी)",
        "greeting": "नमस्ते! मैं WeatherGPT हूँ, आपका पहाड़ी मौसम सहायक।",
    },
    "hinglish": {
        "name": "Hinglish (हिंग्लिश)",
        "greeting": "Hello! Main WeatherGPT hoon, aapka weather aur disaster advisory assistant.",
    },
    "en": {
        "name": "English",
        "greeting": "Hello! I am WeatherGPT, your weather decision intelligence assistant.",
    },
    "mr": {
        "name": "Marathi (मराठी)",
        "greeting": "नमस्कार! मी WeatherGPT आहे, तुमचा हवामान आणि आपत्ती सहाय्यक.",
    },
    "ne": {
        "name": "Nepali (नेपाली)",
        "greeting": "नमस्ते! म WeatherGPT हुँ, तपाईंको मौसम तथा विपद् सतर्कता सहायक।",
    },
    "pa": {
        "name": "Punjabi (ਪੰਜਾਬੀ)",
        "greeting": "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ WeatherGPT ਹਾਂ, ਤੁਹਾਡਾ ਮੌਸਮ ਸਹਾਇਕ।",
    },
    "bn": {
        "name": "Bengali (বাংলা)",
        "greeting": "নমস্কার! আমি WeatherGPT, আপনার আবহাওয়া সহায়ক।",
    },
    "ta": {
        "name": "Tamil (தமிழ்)",
        "greeting": "வணக்கம்! நான் WeatherGPT, உங்கள் வானிலை உதவியாளர்.",
    },
    "te": {
        "name": "Telugu (తెలుగు)",
        "greeting": "నమస్కారం! నేను WeatherGPT, మీ వాతావరణ సహాయకుడిని.",
    },
    "gu": {
        "name": "Gujarati (ગુજરાતી)",
        "greeting": "નમસ્તે! હું WeatherGPT છું, તમારો હવામાન સહાયક.",
    },
    "ur": {
        "name": "Urdu (اردو)",
        "greeting": "السلام علیکم! میں WeatherGPT ہوں، آپ کا موسمی معاون۔",
    },
    "sa": {
        "name": "Sanskrit (संस्कृतम्)",
        "greeting": "नमस्कारः! अहं WeatherGPT, भवतः ऋतुसहायकः।",
    },
}

# Lexical markers for Himalayan dialects
GARHWALI_TOKENS = {
    "छौं", "छौ", "दगड़", "दगड्या", "बाठ", "घाम", "पाणी", "गौं", "ब्यो", "कनक",
    "क्वी", "बरखा", "ब्वारी", "थौ", "डांडा", "धार", "भैबन्द", "म्यर", "तेरो",
    "गढ़वाली", "चमोली", "रुद्रप्रयाग", "पौड़ी", "टिहरी", "उत्तरकाशी"
}

KUMAONI_TOKENS = {
    "छै", "पैलाग", "दाजू", "भुली", "चेली", "नौनि", "कौतिक", "डाना", "काना",
    "जून", "म्यार", "त्यर", "बल्द", "बाखरो", "कुमाऊँनी", "कुमाउनी", "अल्मोड़ा",
    "नैनीताल", "पिथौरागढ़", "बागेश्वर", "चंपावत"
}

HINGLISH_MARKERS = {
    "kya", "hai", "hain", "mausam", "kaisa", "kaisi", "kaise", "barish", "baarish",
    "pani", "paani", "batao", "bataiye", "badh", "baadh", "khatra", "bata do",
    "aaj", "kal", "kab", "hoga", "hogi", "rahega", "rahegi", "rukegi", "ruka",
    "me", "mein", "pe", "par", "se", "ko", "ki", "ka", "ke", "yahan", "wahan",
    "kitna", "kitni", "bhai", "bhaiya", "pahad", "pahar", "rasta", "road"
}


LANGUAGE_NAME_TO_CODE = {
    "english": "en",
    "hindi": "hi",
    "marathi": "mr",
    "nepali": "ne",
    "punjabi": "pa",
    "bengali": "bn",
    "bangla": "bn",
    "tamil": "ta",
    "telugu": "te",
    "gujarati": "gu",
    "urdu": "ur",
    "sanskrit": "sa",
    "garhwali": "garh",
    "kumaoni": "kuma",
    "pahadi": "pahadi",
    "hinglish": "hinglish",
}


def detect_dialect_and_language(
    transcription: str,
    whisper_language: str = "hi",
    confidence: float = 0.90,
) -> DialectClassification:
    """
    Classify dialect and language from transcription text and Whisper language code.
    Returns DialectClassification with canonical code, display name, confidence, and greeting.
    """
    norm_whisper_lang = (whisper_language or "hi").strip().lower()
    norm_whisper_lang = LANGUAGE_NAME_TO_CODE.get(norm_whisper_lang, norm_whisper_lang)

    text = transcription.strip()
    if not text:
        reg_code = norm_whisper_lang if norm_whisper_lang in LANGUAGE_REGISTRY else "hi"
        reg = LANGUAGE_REGISTRY[reg_code]
        return DialectClassification(
            language_code=reg_code,
            language_name=reg["name"],
            confidence=0.5,
            greeting=reg["greeting"],
        )

    words = set(re.findall(r"[\w']+", text.lower()))

    # Check for Garhwali markers
    garh_matches = len(words.intersection({t.lower() for t in GARHWALI_TOKENS}))
    if garh_matches >= 1 or any(tok in text for tok in ["छौं", "छौ", "दगड़", "बाठ", "घाम", "पाणी"]):
        reg = LANGUAGE_REGISTRY["garh"]
        return DialectClassification("garh", reg["name"], min(0.98, confidence + 0.05), reg["greeting"])

    # Check for Kumaoni markers
    kuma_matches = len(words.intersection({t.lower() for t in KUMAONI_TOKENS}))
    if kuma_matches >= 1 or any(tok in text for tok in ["पैलाग", "दाजू", "कसो छै", "छै", "भुली"]):
        reg = LANGUAGE_REGISTRY["kuma"]
        return DialectClassification("kuma", reg["name"], min(0.98, confidence + 0.05), reg["greeting"])

    # Check for Hinglish or English (Latin alphabet)
    is_latin = bool(re.search(r"^[a-zA-Z0-9\s.,?!'\"\-_/]+$", text))
    if is_latin:
        hinglish_hits = sum(1 for tok in HINGLISH_MARKERS if tok in words)
        if hinglish_hits >= 2 or (hinglish_hits >= 1 and any(w in words for w in ["kya", "kaisa", "hai", "batao"])):
            reg = LANGUAGE_REGISTRY["hinglish"]
            return DialectClassification("hinglish", reg["name"], 0.92, reg["greeting"])
        else:
            reg = LANGUAGE_REGISTRY["en"]
            return DialectClassification("en", reg["name"], confidence, reg["greeting"])

    # Check for Marathi, Bengali, Nepali, Punjabi, etc.
    if norm_whisper_lang in LANGUAGE_REGISTRY:
        reg = LANGUAGE_REGISTRY[norm_whisper_lang]
        return DialectClassification(norm_whisper_lang, reg["name"], confidence, reg["greeting"])

    # Fallback to Hindi if Devanagari is present, otherwise English
    if re.search(r"[\u0900-\u097F]", text):
        reg = LANGUAGE_REGISTRY["hi"]
        return DialectClassification("hi", reg["name"], confidence, reg["greeting"])

    reg = LANGUAGE_REGISTRY.get("en", LANGUAGE_REGISTRY["hi"])
    return DialectClassification("en", reg["name"], confidence, reg["greeting"])
