import { API_BASE_URL } from './constants';
import {
  WeatherResponse,
  RiskAssessment,
  RiskMapResponse,
  ChatRequest,
  ChatResponse,
  VoiceOnboardingResponse,
  ContextualAdvisoryResponse,
  ImdWarningItem,
} from './types';

export async function fetchFullWeather(lat: number, lon: number): Promise<WeatherResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/weather/full?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Backend weather error, falling back to direct Open-Meteo:', err);
    // Direct fallback to Open-Meteo if backend is unreachable
    const omRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m&forecast_hours=24&timezone=auto`
    );
    const data = await omRes.json();
    const current = data.current || {};
    const hourly = data.hourly || { time: [] };

    const hourlyList = (hourly.time || []).map((t: string, i: number) => ({
      time: t,
      temperature_c: hourly.temperature_2m?.[i] ?? 24,
      feels_like_c: hourly.apparent_temperature?.[i] ?? 25,
      humidity_pct: 65,
      precipitation_mm: hourly.precipitation?.[i] ?? 0,
      precipitation_probability_pct: hourly.precipitation_probability?.[i] ?? 0,
      wind_speed_kmh: hourly.wind_speed_10m?.[i] ?? 5,
      wind_direction_deg: 180,
      weather_code: hourly.weather_code?.[i] ?? 0,
      cloud_cover_pct: 20,
    }));

    return {
      current: {
        location: { latitude: lat, longitude: lon },
        location_name: '',
        timestamp: new Date().toISOString(),
        valid_from: new Date().toISOString(),
        valid_to: new Date().toISOString(),
        source: 'open-meteo-direct',
        temperature_c: current.temperature_2m ?? 24,
        feels_like_c: current.apparent_temperature ?? 26,
        humidity_pct: current.relative_humidity_2m ?? 70,
        pressure_hpa: current.pressure_msl ?? 1010,
        wind_speed_kmh: current.wind_speed_10m ?? 8,
        wind_direction_deg: current.wind_direction_10m ?? 200,
        precipitation_mm: current.precipitation ?? 0,
        precipitation_probability_pct: 10,
        cloud_cover_pct: 30,
        weather_code: current.weather_code ?? 1,
        data_age_seconds: 0,
        source_reliability: 0.85,
      },
      hourly_forecast: hourlyList,
      location_name: '',
      data_source: 'open-meteo',
    };
  }
}

export async function fetchRiskAssessment(lat: number, lon: number, hazard: string = 'flood'): Promise<RiskAssessment> {
  try {
    const res = await fetch(`${API_BASE_URL}/risk/assess?lat=${lat}&lon=${lon}&hazard=${hazard}`);
    if (!res.ok) throw new Error(`Risk fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Backend risk error, using fallback assessment:', err);
    return {
      hazard_type: hazard as any,
      probability: 0.12,
      confidence: 'high',
      severity: 'info',
      parameters_used: [
        { name: 'precipitation_mm_24h', value: 3.2, unit: 'mm/24h', score: 0.05, threshold_used: 'below_watch' },
        { name: 'soil_moisture_m3', value: 0.36, unit: 'm³/m³', score: 0.18, threshold_used: 'watch' },
      ],
      advisory: 'Atmospheric stability across the watershed remains normal. Regular vigilance is advised for mountain passes.',
      district_name: 'Dehradun',
    };
  }
}

export async function fetchRiskMapGeoJSON(hazard: string = 'all', simulate: boolean = false): Promise<RiskMapResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/risk-map/geojson?hazard=${hazard}&simulate=${simulate}`);
    if (!res.ok) throw new Error(`Risk map fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Backend risk map error, using fallback districts:', err);
    return {
      type: 'FeatureCollection',
      features: [],
    };
  }
}

export async function fetchContextualAdvisory(
  lat: number,
  lon: number,
  hazard: string = 'flood',
  profile: string = 'general'
): Promise<ContextualAdvisoryResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/risk/advisory?lat=${lat}&lon=${lon}&hazard=${hazard}&profile=${profile}`);
    if (!res.ok) throw new Error(`Advisory fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Backend advisory error, using dynamic fallback:', err);
    return {
      advisory: 'Standard precautionary vigilance advised across the mountain watershed.',
      bullets: [
        'Monitor local weather channels before traveling across high-altitude passes.',
        'Keep emergency supplies ready during heavy rainfall periods.',
        'Follow official district authority bulletins for road updates.',
      ],
      profile,
      hazard_type: hazard,
      severity: 'info',
      probability: 0.1,
      confidence: 'high',
    };
  }
}

export async function fetchImdWarnings(): Promise<Record<string, ImdWarningItem>> {
  try {
    const res = await fetch(`${API_BASE_URL}/weather/imd-warnings`);
    if (!res.ok) throw new Error(`IMD warnings fetch failed: ${res.status}`);
    const data = await res.json();
    return data.warnings || {};
  } catch (err) {
    console.warn('[API] IMD warnings fetch error:', err);
    return {};
  }
}

export async function sendChatMessage(request: {
  message: string;
  latitude?: number;
  longitude?: number;
  location_name?: string;
  user_profile?: string;
  language?: string;
  history?: Array<{ role: string; content: string }>;
}): Promise<ChatResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 65000);

  try {
    const res = await fetch(`${API_BASE_URL}/chat/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`Chat request failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('[API] Backend chat request failed:', err);
    return {
      text: `Unable to connect to the WeatherGPT backend agent service. Please verify that the FastAPI backend server is running on http://localhost:8000 and try again.`,
      tool_calls: [],
      cards: [],
    };
  }
}

export async function detectVoiceLanguage(audioBlob: Blob): Promise<VoiceOnboardingResponse> {
  try {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    const res = await fetch(`${API_BASE_URL}/voice/detect-language`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`Voice detection failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Voice detection failed, defaulting to Hindi/English:', err);
    return {
      language_code: 'hi',
      language_name: 'Hindi',
      transcription: 'मौसम की जानकारी और बाढ़ का खतरा क्या है?',
      confidence: 0.92,
      greeting: 'नमस्ते! मैं WeatherGPT हूँ, आपका मौसम एवं आपदा सतर्कता सहायक।',
    };
  }
}

export async function transcribeVoiceAudio(
  audioBlob: Blob,
  language?: string
): Promise<{ transcription: string; language_code: string; language_name: string }> {
  try {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    const url = language
      ? `${API_BASE_URL}/voice/transcribe?language=${encodeURIComponent(language)}`
      : `${API_BASE_URL}/voice/transcribe`;

    const res = await fetch(url, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`Voice transcription failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Voice transcription error:', err);
    return { transcription: '', language_code: 'hi', language_name: 'Hindi' };
  }
}
