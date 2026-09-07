import { DistrictInfo } from './types';

export const DIRECT_BACKEND_URL =
  typeof window !== 'undefined' && window.location?.hostname
    ? `http://${window.location.hostname}:8000/api/v1`
    : 'http://localhost:8000/api/v1';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined'
    ? '/api/v1'
    : process.env.INTERNAL_BACKEND_URL
    ? `${process.env.INTERNAL_BACKEND_URL}/api/v1`
    : 'http://localhost:8000/api/v1');

export const UTTARAKHAND_DISTRICTS: DistrictInfo[] = [
  { name: 'Dehradun', lat: 30.3165, lon: 78.0322, elevation: 'High', flood_prone: true, landslide_prone: true },
  { name: 'Haridwar', lat: 29.9457, lon: 78.1642, elevation: 'Low (Plains)', flood_prone: true, landslide_prone: false },
  { name: 'Tehri Garhwal', lat: 30.3930, lon: 78.4810, elevation: 'High (Dam Zone)', flood_prone: true, landslide_prone: true },
  { name: 'Uttarkashi', lat: 30.7268, lon: 78.4354, elevation: 'Very High', flood_prone: true, landslide_prone: true },
  { name: 'Chamoli', lat: 30.4025, lon: 79.3301, elevation: 'Very High (Valley)', flood_prone: true, landslide_prone: true },
  { name: 'Rudraprayag', lat: 30.2840, lon: 78.9800, elevation: 'High (River Confluence)', flood_prone: true, landslide_prone: true },
  { name: 'Pauri Garhwal', lat: 30.1470, lon: 78.7760, elevation: 'High', flood_prone: true, landslide_prone: true },
  { name: 'Pithoragarh', lat: 29.5826, lon: 80.2181, elevation: 'Very High (Border)', flood_prone: false, landslide_prone: true },
  { name: 'Bageshwar', lat: 29.8380, lon: 79.7710, elevation: 'High', flood_prone: true, landslide_prone: true },
  { name: 'Almora', lat: 29.5971, lon: 79.6591, elevation: 'High', flood_prone: false, landslide_prone: true },
  { name: 'Nainital', lat: 29.3919, lon: 79.4542, elevation: 'High (Lake Basin)', flood_prone: true, landslide_prone: true },
  { name: 'Champawat', lat: 29.3319, lon: 80.0910, elevation: 'Medium', flood_prone: false, landslide_prone: true },
  { name: 'Udham Singh Nagar', lat: 28.9800, lon: 79.4060, elevation: 'Low (Terai Plain)', flood_prone: true, landslide_prone: false },
];

export const SUPPORTED_LANGUAGES = [
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', greeting: 'नमस्ते! मैं WeatherGPT हूँ, आपका मौसम एवं आपदा सतर्कता सहायक।' },
  { code: 'garh', name: 'Garhwali', native: 'गढ़वाली', greeting: 'नमस्कार! मैं WeatherGPT छौं, उत्तराखंड मौसमी आपदा सहायक।' },
  { code: 'kuma', name: 'Kumaoni', native: 'कुमाऊँनी', greeting: 'पैलाग! मैं WeatherGPT छू, आपका मौसम एवं आपदा सहायक।' },
  { code: 'en', name: 'English', native: 'English', greeting: 'Hello! I am WeatherGPT, your weather decision intelligence assistant.' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', greeting: 'नमस्कार! मी WeatherGPT आहे, तुमचा हवामान आणि आपत्ती निर्णय सहाय्यक.' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', greeting: 'নমস্কার! আমি WeatherGPT, আপনার আবহাওয়া সিদ্ধান্ত সহকারী।' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', greeting: 'வணக்கம்! நான் WeatherGPT, உங்கள் வானிலை முடிவெடுக்கும் உதவியாளர்.' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', greeting: 'నమస్కారం! నేను WeatherGPT, మీ వాతావరణ సహాయకుడిని.' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', greeting: 'નમસ્તે! હું WeatherGPT છું, તમારો હવામાન સહાયક.' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', greeting: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ WeatherGPT ਹਾਂ, ਤੁਹਾਡਾ ਮੌਸਮ ਸਹਾਇਕ।' },
];

export const SEVERITY_COLORS: Record<string, { bg: string; text: string; border: string; glow: string; label: string; dot: string }> = {
  info: {
    bg: 'rgba(16, 185, 129, 0.12)',
    text: '#34d399',
    border: 'rgba(16, 185, 129, 0.3)',
    glow: 'rgba(16, 185, 129, 0.4)',
    label: 'NORMAL / LOW RISK',
    dot: '#10b981',
  },
  watch: {
    bg: 'rgba(234, 179, 8, 0.14)',
    text: '#fbbf24',
    border: 'rgba(234, 179, 8, 0.35)',
    glow: 'rgba(234, 179, 8, 0.4)',
    label: 'WATCH (ADVISORY)',
    dot: '#eab308',
  },
  warning: {
    bg: 'rgba(249, 115, 22, 0.18)',
    text: '#fb923c',
    border: 'rgba(249, 115, 22, 0.45)',
    glow: 'rgba(249, 115, 22, 0.45)',
    label: 'WARNING (ORANGE)',
    dot: '#f97316',
  },
  critical: {
    bg: 'rgba(239, 68, 68, 0.22)',
    text: '#f87171',
    border: 'rgba(239, 68, 68, 0.55)',
    glow: 'rgba(239, 68, 68, 0.6)',
    label: 'CRITICAL ALERT (RED)',
    dot: '#ef4444',
  },
};
