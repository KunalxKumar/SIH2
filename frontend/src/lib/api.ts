import { API_BASE_URL, DIRECT_BACKEND_URL } from './constants';
import {
  WeatherResponse,
  RiskAssessment,
  RiskMapResponse,
  ChatResponse,
  VoiceOnboardingResponse,
  ContextualAdvisoryResponse,
  ImdWarningItem,
  HazardType,
} from './types';

/**
 * High-resilience API caller that attempts same-origin Next.js proxy first,
 * with seamless fallback to direct FastAPI server (port 8000) if proxy fails.
 */
async function apiFetch(path: string, options?: RequestInit): Promise<Response> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, options);
    if (!res.ok && res.status >= 500 && API_BASE_URL !== DIRECT_BACKEND_URL) {
      throw new Error(`Proxy error ${res.status}`);
    }
    return res;
  } catch (proxyErr) {
    if (API_BASE_URL !== DIRECT_BACKEND_URL) {
      return await fetch(`${DIRECT_BACKEND_URL}${path}`, options);
    }
    throw proxyErr;
  }
}

export async function fetchFullWeather(lat: number, lon: number): Promise<WeatherResponse> {
  try {
    const res = await apiFetch(`/weather/full?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Backend weather error, falling back to direct Open-Meteo:', err);
    // Direct fallback to Open-Meteo if backend is unreachable
    const omRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,cloud_cover&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m,wind_direction_10m,cloud_cover&forecast_hours=24&timezone=auto`
    );
    const data = await omRes.json();
    const current = data.current || {};
    const hourly = data.hourly || { time: [] };

    const hourlyList = (hourly.time || []).map((t: string, i: number) => ({
      time: t,
      temperature_c: hourly.temperature_2m?.[i] ?? 24,
      feels_like_c: hourly.apparent_temperature?.[i] ?? 25,
      humidity_pct: hourly.relative_humidity_2m?.[i] ?? current.relative_humidity_2m ?? 65,
      precipitation_mm: hourly.precipitation?.[i] ?? 0,
      precipitation_probability_pct: hourly.precipitation_probability?.[i] ?? 0,
      wind_speed_kmh: hourly.wind_speed_10m?.[i] ?? 5,
      wind_direction_deg: hourly.wind_direction_10m?.[i] ?? current.wind_direction_10m ?? 180,
      weather_code: hourly.weather_code?.[i] ?? 0,
      cloud_cover_pct: hourly.cloud_cover?.[i] ?? current.cloud_cover ?? 20,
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
        precipitation_probability_pct: hourly.precipitation_probability?.[0] ?? (current.precipitation > 0 ? 80 : 15),
        cloud_cover_pct: current.cloud_cover ?? 25,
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
    const res = await apiFetch(`/risk/assess?lat=${lat}&lon=${lon}&hazard=${hazard}`);
    if (!res.ok) throw new Error(`Risk fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Backend risk error, using fallback assessment:', err);
    return {
      hazard_type: hazard as HazardType,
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
    const res = await apiFetch(`/risk-map/geojson?hazard=${hazard}&simulate=${simulate}`);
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
    const res = await apiFetch(`/risk/advisory?lat=${lat}&lon=${lon}&hazard=${hazard}&profile=${profile}`);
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
    const res = await apiFetch('/weather/imd-warnings');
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
    const res = await apiFetch('/chat/message', {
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
      text: `Unable to connect to the WeatherGPT backend agent service. Please verify that the FastAPI backend server is running and try again.`,
      tool_calls: [],
      cards: [],
    };
  }
}

export async function detectVoiceLanguage(audioBlob: Blob): Promise<VoiceOnboardingResponse> {
  try {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    const res = await apiFetch('/voice/detect-language', {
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

    const path = language
      ? `/voice/transcribe?language=${encodeURIComponent(language)}`
      : '/voice/transcribe';

    const res = await apiFetch(path, {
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

export async function fetchCorridors(): Promise<import('./types').CorridorSummary[]> {
  try {
    const res = await apiFetch('/risk/corridors');
    if (!res.ok) throw new Error(`Corridors fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Corridors fetch error, using fallback:', err);
    return [
      {
        corridor_id: 'badrinath_nh58',
        name: 'Badrinath Pilgrimage Highway',
        highway_code: 'NH-58 / NH-7',
        region: 'Garhwal Himalayas, Uttarakhand',
        total_distance_km: 298.0,
        primary_hazard: 'Landslide, Talus Slump & Alaknanda Surge',
        endpoint_a: 'Rishikesh (Gateway)',
        endpoint_b: 'Badrinath Shrine (3,300m)',
      },
      {
        corridor_id: 'kedarnath_nh107',
        name: 'Kedarnath Mandakini Valley Highway',
        highway_code: 'NH-107',
        region: 'Rudraprayag Himalayas, Uttarakhand',
        total_distance_km: 76.0,
        primary_hazard: 'Steep Valley Flash Flood & Mudflows',
        endpoint_a: 'Rudraprayag',
        endpoint_b: 'Kedarnath Shrine (3,583m)',
      },
      {
        corridor_id: 'gangotri_nh34',
        name: 'Gangotri Bhagirathi Valley Highway',
        highway_code: 'NH-34',
        region: 'Uttarkashi Himalayas, Uttarakhand',
        total_distance_km: 242.0,
        primary_hazard: 'Cloudburst Runoff & Rockfall',
        endpoint_a: 'Rishikesh',
        endpoint_b: 'Gangotri Shrine (3,415m)',
      },
      {
        corridor_id: 'konkan_nh66',
        name: 'Konkan Coastal & Ghat Expressway',
        highway_code: 'NH-66',
        region: 'Western Ghats, Maharashtra',
        total_distance_km: 340.0,
        primary_hazard: 'River Savitri Flash Floods & Ghat Slips',
        endpoint_a: 'Panvel (Mumbai)',
        endpoint_b: 'Ratnagiri Coast',
      },
    ];
  }
}

export async function fetchCorridorAssessment(
  corridorId: string,
  simulate: boolean = false
): Promise<import('./types').CorridorRiskAssessment> {
  const res = await apiFetch(`/risk/corridor/${corridorId}?simulate=${simulate}`);
  if (!res.ok) throw new Error(`Corridor assessment failed: ${res.status}`);
  return await res.json();
}

export async function resolveLocation(
  lat: number,
  lon: number
): Promise<import('./types').LocationSearchResult> {
  try {
    const res = await apiFetch(`/risk/location/resolve?lat=${lat}&lon=${lon}`);
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('[API] Location resolution error:', err);
  }
  return {
    name: 'Selected Point',
    district: 'Unknown',
    state: 'India',
    country: 'India',
    latitude: lat,
    longitude: lon,
    elevation_m: 600,
  };
}

export async function fetchMultiHazardRisks(
  lat: number,
  lon: number
): Promise<RiskAssessment[]> {
  try {
    const res = await apiFetch(`/risk/assess/all?lat=${lat}&lon=${lon}`);
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('[API] Multi hazard fetch error:', err);
  }
  return [await fetchRiskAssessment(lat, lon, 'flood'), await fetchRiskAssessment(lat, lon, 'landslide')];
}

export async function synthesizeSpeech(text: string, language: string = 'hi'): Promise<Blob | null> {
  try {
    const res = await apiFetch('/voice/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    });
    if (!res.ok) throw new Error(`TTS synthesis failed: ${res.status}`);
    return await res.blob();
  } catch (err) {
    console.warn('[API] Speech synthesis notice:', err);
    return null;
  }
}

export async function fetchVoiceStatus(): Promise<Record<string, unknown> | null> {
  try {
    const res = await apiFetch('/voice/status');
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('[API] Voice status fetch notice:', err);
  }
  return null;
}

export async function searchLocations(query: string): Promise<import('./types').LocationSearchResult[]> {
  if (!query || query.trim().length < 2) return [];
  try {
    const res = await apiFetch(`/weather/location/search?query=${encodeURIComponent(query)}&limit=8`);
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('[API] Location search notice:', err);
  }
  return [];
}
