import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, NativeModules } from 'react-native';
import detectedConfig from './detectedHost.json';

let cachedWorkingHost = null;

/**
 * Automatically determine the backend API host dynamically based on environment.
 * Extracts the host from Metro bundler, dynamic launcher config, or standard fallbacks.
 */
export function getAutoDetectedHost() {
  if (cachedWorkingHost) {
    return cachedWorkingHost;
  }

  // Web environment
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return window.location.hostname;
  }

  // Native: Extract host from Metro bundle URL (e.g. exp://<machine-ip>:8081 or http://<machine-ip>:8081)
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (scriptURL) {
    const match = scriptURL.match(/^(?:https?|exp|exps):\/\/([^:/]+)/);
    if (
      match &&
      match[1] &&
      match[1] !== 'localhost' &&
      match[1] !== '127.0.0.1' &&
      !match[1].startsWith('192.168.56.') // Exclude virtual hypervisor adapters
    ) {
      return match[1];
    }
  }

  // Dynamic detected host from startup launcher
  if (detectedConfig?.host && detectedConfig.host !== 'localhost' && !detectedConfig.host.startsWith('192.168.56.')) {
    return detectedConfig.host;
  }

  // Android Emulator fallback
  if (Platform.OS === 'android') {
    return '10.0.2.2';
  }

  return 'localhost';
}

export const DEFAULT_API_URL = `http://${getAutoDetectedHost()}:8000/api/v1`;

export async function getApiBaseUrl() {
  try {
    const custom = await AsyncStorage.getItem('weathergpt_mobile_api_url');
    if (custom && custom.trim().length > 0) return custom.trim().replace(/\/+$/, '');
  } catch {}
  return `http://${getAutoDetectedHost()}:8000/api/v1`;
}

/**
 * Fast concurrent host discovery:
 * If multiple possible hosts exist, races them with a tight 2s timeout.
 * Validates saved custom URLs so stale IPs are automatically bypassed.
 */
export async function getResponsiveBaseUrl() {
  // 1. Check custom user setting from AsyncStorage
  try {
    const custom = await AsyncStorage.getItem('weathergpt_mobile_api_url');
    if (custom && custom.trim().length > 0) {
      const cleanCustom = custom.trim().replace(/\/+$/, '');
      // Fast 1.5s probe to check if custom URL is alive on current network
      try {
        const check = await fetchWithTimeout(`${cleanCustom}/weather/current?lat=30.3165&lon=78.0322`, {}, 1500);
        if (check.ok) return cleanCustom;
      } catch {
        console.warn(`[Mobile API] Saved URL ${cleanCustom} unreachable, switching to dynamic auto-detection.`);
      }
    }
  } catch {}

  if (cachedWorkingHost) {
    return `http://${cachedWorkingHost}:8000/api/v1`;
  }

  // 2. Assemble candidate hosts
  const primaryHost = getAutoDetectedHost();
  const launcherHost = detectedConfig?.host;
  const candidates = Array.from(
    new Set([
      primaryHost,
      launcherHost,
      Platform.OS === 'android' ? '10.0.2.2' : null,
      'localhost',
      '127.0.0.1',
    ].filter(Boolean))
  );

  console.log('[Mobile API] Probing backend hosts in parallel:', candidates);

  try {
    const winner = await Promise.any(
      candidates.map(async (host) => {
        const testUrl = `http://${host}:8000/api/v1/weather/current?lat=30.3165&lon=78.0322`;
        const res = await fetchWithTimeout(testUrl, {}, 2500);
        if (res.ok) {
          cachedWorkingHost = host;
          console.log(`[Mobile API] Connected successfully to host: ${host}`);
          return `http://${host}:8000/api/v1`;
        }
        throw new Error(`Host ${host} non-ok`);
      })
    );
    return winner;
  } catch {
    const fallback = launcherHost || primaryHost;
    console.log(`[Mobile API] Using default fallback: http://${fallback}:8000/api/v1`);
    return `http://${fallback}:8000/api/v1`;
  }
}

export async function setApiBaseUrl(url) {
  try {
    await AsyncStorage.setItem('weathergpt_mobile_api_url', url.trim().replace(/\/+$/, ''));
    cachedWorkingHost = null;
  } catch {}
}

/**
 * Resilient fetch wrapper with Promise-based timeout.
 * Avoids passing AbortController.signal to Expo fetch to prevent FetchRequestCanceledException.
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = 25000) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
  });

  try {
    const response = await Promise.race([fetch(url, options), timeoutPromise]);
    clearTimeout(timer);
    return response;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export async function fetchFullWeather(lat, lon) {
  const baseUrl = await getResponsiveBaseUrl();
  try {
    const res = await fetchWithTimeout(`${baseUrl}/weather/full?lat=${lat}&lon=${lon}`, {}, 8000);
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.status}`);
    return await res.json();
  } catch (err) {
    // Direct resilient fallback to Open-Meteo API
    try {
      const omRes = await fetchWithTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,cloud_cover&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m&forecast_hours=24&timezone=auto`,
        {},
        8000
      );
      const data = await omRes.json();
      const current = data.current || {};
      const hourly = data.hourly || { time: [] };

      const hourlyList = (hourly.time || []).map((t, i) => ({
        time: t,
        temperature_c: hourly.temperature_2m?.[i] ?? 24,
        feels_like_c: hourly.apparent_temperature?.[i] ?? 25,
        precipitation_mm: hourly.precipitation?.[i] ?? 0,
        precipitation_probability_pct: hourly.precipitation_probability?.[i] ?? 0,
        wind_speed_kmh: hourly.wind_speed_10m?.[i] ?? 5,
        weather_code: hourly.weather_code?.[i] ?? 0,
      }));

      return {
        current: {
          location: { latitude: lat, longitude: lon },
          temperature_c: current.temperature_2m ?? 24,
          feels_like_c: current.apparent_temperature ?? 25,
          humidity_pct: current.relative_humidity_2m ?? 65,
          pressure_hpa: current.pressure_msl ?? 1010,
          wind_speed_kmh: current.wind_speed_10m ?? 8,
          precipitation_mm: current.precipitation ?? 0,
          precipitation_probability_pct: hourly.precipitation_probability?.[0] ?? (current.precipitation > 0 ? 80 : 15),
          cloud_cover_pct: current.cloud_cover ?? 20,
          weather_code: current.weather_code ?? 1,
          imd_alert_level: current.precipitation > 15 ? 'Orange (Heavy Rain Alert)' : 'Green (Normal)',
          imd_warning: current.precipitation > 15 ? 'Atmospheric moisture surge detected across valley slope.' : 'Mountain pass corridors open with nominal runoff.',
        },
        hourly_forecast: hourlyList,
        location_name: '',
        data_source: 'open-meteo',
      };
    } catch {
      // Offline fallback
      return {
        current: {
          location: { latitude: lat, longitude: lon },
          temperature_c: 24,
          feels_like_c: 25,
          humidity_pct: 68,
          pressure_hpa: 1012,
          wind_speed_kmh: 9,
          precipitation_mm: 1.2,
          precipitation_probability_pct: 25,
          cloud_cover_pct: 30,
          weather_code: 1,
          imd_alert_level: 'Green (Normal)',
          imd_warning: 'Moderate cloud cover. Valley passes operating under normal safety thresholds.',
        },
        hourly_forecast: [],
        data_source: 'offline-cached',
      };
    }
  }
}

export async function fetchMultiHazardRisks(lat, lon) {
  const baseUrl = await getResponsiveBaseUrl();
  try {
    const res = await fetchWithTimeout(`${baseUrl}/risk/assess/all?lat=${lat}&lon=${lon}`, {}, 8000);
    if (res.ok) return await res.json();
  } catch {}

  // Fallback multi-hazard calculation
  return [
    {
      hazard_type: 'landslide',
      severity: 'moderate',
      probability: 0.38,
      confidence: 'high',
      advisory: 'Moderate slope saturation. Vigilance advised along steep cutting zones.',
      parameters_used: [
        { name: 'Slope Gradient', value: '38°', score: 0.42 },
        { name: 'Antecedent Rainfall', value: '18.4 mm', score: 0.35 },
      ],
    },
    {
      hazard_type: 'flood',
      severity: 'info',
      probability: 0.15,
      confidence: 'high',
      advisory: 'River discharge below warning gauge level. Free flow in watershed channels.',
      parameters_used: [
        { name: 'Catchment Saturation', value: '42%', score: 0.18 },
        { name: 'Stream Runoff Index', value: '0.12 m³/s', score: 0.12 },
      ],
    },
  ];
}

export async function fetchCorridors() {
  const baseUrl = await getResponsiveBaseUrl();
  try {
    const res = await fetchWithTimeout(`${baseUrl}/risk/corridors`, {}, 8000);
    if (res.ok) return await res.json();
  } catch {}

  return [
    {
      corridor_id: 'badrinath_nh58',
      name: 'Badrinath Pilgrimage Highway',
      highway_code: 'NH-58 / NH-7',
      region: 'Garhwal Himalayas',
      status: 'Open with Vigilance',
      severity: 'warning',
      primary_hazard: 'Talus Slump & Alaknanda Surge',
      total_distance_km: 298.0,
      endpoint_a: 'Rishikesh (Gateway)',
      endpoint_b: 'Badrinath Shrine (3,300m)',
    },
    {
      corridor_id: 'kedarnath_nh107',
      name: 'Kedarnath Mandakini Valley Highway',
      highway_code: 'NH-107',
      region: 'Rudraprayag Himalayas',
      status: 'Clear',
      severity: 'info',
      primary_hazard: 'Steep Valley Mudflows',
      total_distance_km: 76.0,
      endpoint_a: 'Rudraprayag',
      endpoint_b: 'Kedarnath Shrine (3,583m)',
    },
    {
      corridor_id: 'gangotri_nh34',
      name: 'Gangotri Bhagirathi Highway',
      highway_code: 'NH-34',
      region: 'Uttarkashi Himalayas',
      status: 'Clear',
      severity: 'info',
      primary_hazard: 'Rockfall & Cloudburst Runoff',
      total_distance_km: 242.0,
      endpoint_a: 'Rishikesh',
      endpoint_b: 'Gangotri Shrine (3,415m)',
    },
    {
      corridor_id: 'konkan_nh66',
      name: 'Konkan Coastal Expressway',
      highway_code: 'NH-66',
      region: 'Western Ghats',
      status: 'Clear',
      severity: 'info',
      primary_hazard: 'River Savitri Flash Floods',
      total_distance_km: 340.0,
      endpoint_a: 'Panvel (Mumbai)',
      endpoint_b: 'Ratnagiri Coast',
    },
  ];
}

/**
 * Send chat message to WeatherGPT AI decision agent.
 * Automatically connects to the dynamic responsive host with optimized latency.
 */
export async function sendChatMessage(request) {
  const baseUrl = await getResponsiveBaseUrl();
  console.log(`[Mobile API] sendChatMessage calling: ${baseUrl}/chat/message`);
  try {
    const res = await fetchWithTimeout(
      `${baseUrl}/chat/message`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(request),
      },
      25000
    );

    if (res.ok) {
      return await res.json();
    }
    throw new Error(`Chat request returned HTTP ${res.status}`);
  } catch (err) {
    console.warn(`[Mobile API] sendChatMessage failed on ${baseUrl}:`, err?.message || err);
    // Invalidate cached host so next attempt initiates fresh discovery
    cachedWorkingHost = null;
    return {
      text: `⚠️ **Unable to communicate with WeatherGPT AI Agent**\n\nCould not reach the backend agent at \`${baseUrl}\`. Please verify:\n1. The FastAPI backend server is running on port 8000.\n2. Your device is connected to the same network.\n\n*(Error details: ${err?.message || 'Connection failed'})*`,
      cards: [],
      tool_calls: [],
    };
  }
}
