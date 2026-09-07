import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { fetchFullWeather, fetchMultiHazardRisks, fetchCorridors } from '../api/client';

const AppContext = createContext(null);

// Comprehensive All-India Multi-Terrain Geospatial Locations
export const DISTRICTS = [
  // --- METROPOLITAN & COMMERCIAL HUBS ---
  { name: 'New Delhi', state: 'Delhi NCR', lat: 28.6139, lon: 77.2090, elevation: '216m', zone: 'metro' },
  { name: 'Mumbai', state: 'Maharashtra', lat: 18.9220, lon: 72.8347, elevation: '14m', zone: 'coastal' },
  { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lon: 77.5946, elevation: '920m', zone: 'metro' },
  { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lon: 88.3639, elevation: '9m', zone: 'coastal' },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lon: 80.2707, elevation: '6m', zone: 'coastal' },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.3850, lon: 78.4867, elevation: '542m', zone: 'metro' },

  // --- NORTHERN PLAINS & AGRO-ZONES ---
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462, elevation: '123m', zone: 'plains' },
  { name: 'Chandigarh', state: 'Punjab/Haryana', lat: 30.7333, lon: 76.7794, elevation: '321m', zone: 'plains' },
  { name: 'Patna', state: 'Bihar', lat: 25.5941, lon: 85.1376, elevation: '53m', zone: 'plains' },
  { name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lon: 82.9739, elevation: '81m', zone: 'plains' },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lon: 75.8577, elevation: '553m', zone: 'plains' },

  // --- ARID & WESTERN REGIONS ---
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lon: 75.7873, elevation: '431m', zone: 'arid' },
  { name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lon: 72.5714, elevation: '53m', zone: 'plains' },
  { name: 'Jodhpur', state: 'Rajasthan', lat: 26.2389, lon: 73.0243, elevation: '231m', zone: 'arid' },

  // --- COASTAL & MARITIME ARTERIES ---
  { name: 'Kochi', state: 'Kerala', lat: 9.9312, lon: 76.2673, elevation: '4m', zone: 'coastal' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lon: 83.2185, elevation: '45m', zone: 'coastal' },
  { name: 'Puri', state: 'Odisha', lat: 19.8135, lon: 85.8312, elevation: '5m', zone: 'coastal' },
  { name: 'Panaji', state: 'Goa', lat: 15.4909, lon: 73.8278, elevation: '7m', zone: 'coastal' },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lon: 73.8567, elevation: '560m', zone: 'metro' },

  // --- HIMALAYAN & HIGH-ALTITUDE PASSES ---
  { name: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lon: 78.0322, elevation: '640m', zone: 'mountain' },
  { name: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lon: 77.1734, elevation: '2276m', zone: 'mountain' },
  { name: 'Manali', state: 'Himachal Pradesh', lat: 32.2396, lon: 77.1887, elevation: '2050m', zone: 'mountain' },
  { name: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lon: 74.7973, elevation: '1585m', zone: 'mountain' },
  { name: 'Leh Ladakh', state: 'Ladakh', lat: 34.1526, lon: 77.5771, elevation: '3524m', zone: 'mountain' },
  { name: 'Chamoli', state: 'Uttarakhand', lat: 30.4025, lon: 79.3301, elevation: '1300m', zone: 'mountain' },
  { name: 'Uttarkashi', state: 'Uttarakhand', lat: 30.7268, lon: 78.4354, elevation: '1158m', zone: 'mountain' },
  { name: 'Rudraprayag', state: 'Uttarakhand', lat: 30.2840, lon: 78.9800, elevation: '895m', zone: 'mountain' },
  { name: 'Nainital', state: 'Uttarakhand', lat: 29.3919, lon: 79.4542, elevation: '2084m', zone: 'mountain' },
  { name: 'Pithoragarh', state: 'Uttarakhand', lat: 29.5826, lon: 80.2181, elevation: '1627m', zone: 'mountain' },
  { name: 'Gangtok', state: 'Sikkim', lat: 27.3389, lon: 88.6065, elevation: '1650m', zone: 'mountain' },
  { name: 'Shillong', state: 'Meghalaya', lat: 25.5788, lon: 91.8933, elevation: '1525m', zone: 'mountain' },
  { name: 'Guwahati', state: 'Assam', lat: 26.1445, lon: 91.7362, elevation: '55m', zone: 'plains' },
];

export function AppProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [language, setLanguage] = useState('hi');
  const [userProfile, setUserProfile] = useState('traveler');
  const [location, setLocation] = useState(DISTRICTS[0]);
  const [weather, setWeather] = useState(null);
  const [risks, setRisks] = useState([]);
  const [corridors, setCorridors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [gpsActive, setGpsActive] = useState(false);

  // App-wide preferences
  const [units, setUnits] = useState('metric');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [telemetryInterval, setTelemetryInterval] = useState('15m');
  const [mapFocusTarget, setMapFocusTarget] = useState(null);

  // Restore saved session & preferences on app mount
  useEffect(() => {
    async function loadSavedState() {
      try {
        const [
          savedAuth,
          savedLang,
          savedProfile,
          savedLoc,
          savedUnits,
          savedNotif,
          savedSound,
          savedInterval,
        ] = await Promise.all([
          AsyncStorage.getItem('weathergpt_mobile_authenticated'),
          AsyncStorage.getItem('weathergpt_mobile_language'),
          AsyncStorage.getItem('weathergpt_mobile_profile'),
          AsyncStorage.getItem('weathergpt_mobile_location'),
          AsyncStorage.getItem('weathergpt_mobile_units'),
          AsyncStorage.getItem('weathergpt_mobile_notifications'),
          AsyncStorage.getItem('weathergpt_mobile_sound'),
          AsyncStorage.getItem('weathergpt_mobile_interval'),
        ]);

        if (savedAuth === 'true') {
          setIsAuthenticated(true);
        }
        if (savedLang) {
          setLanguage(savedLang);
        }
        if (savedProfile) {
          setUserProfile(savedProfile);
        }
        if (savedLoc) {
          try {
            setLocation(JSON.parse(savedLoc));
          } catch {}
        }
        if (savedUnits) {
          setUnits(savedUnits);
        }
        if (savedNotif !== null) {
          setNotificationsEnabled(savedNotif === 'true');
        }
        if (savedSound !== null) {
          setSoundEnabled(savedSound === 'true');
        }
        if (savedInterval) {
          setTelemetryInterval(savedInterval);
        }
      } catch (err) {
        console.warn('Error restoring storage:', err);
      } finally {
        setIsReady(true);
      }
    }
    loadSavedState();
  }, []);

  // Fetch telemetry whenever location updates
  const refreshTelemetry = useCallback(async (targetLocation = location) => {
    setIsLoading(true);
    try {
      const [w, r, c] = await Promise.all([
        fetchFullWeather(targetLocation.lat, targetLocation.lon),
        fetchMultiHazardRisks(targetLocation.lat, targetLocation.lon),
        fetchCorridors(),
      ]);
      setWeather(w);
      setRisks(r);
      setCorridors(c);
    } catch (err) {
      console.warn('Telemetry refresh warning:', err);
    } finally {
      setIsLoading(false);
    }
  }, [location]);

  useEffect(() => {
    if (isReady && isAuthenticated) {
      refreshTelemetry();
    }
  }, [isReady, isAuthenticated, location, refreshTelemetry]);

  // Request native GPS location
  const useGpsLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return false;

      setIsLoading(true);
      setGpsActive(true);
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const nextLoc = {
        name: 'Live GPS Telemetry',
        state: 'Calibrated Coordinate',
        lat: Number(pos.coords.latitude.toFixed(4)),
        lon: Number(pos.coords.longitude.toFixed(4)),
        elevation: 'Live GPS Level',
        zone: pos.coords.latitude > 29.5 ? 'mountain' : 'plains',
      };
      setLocation(nextLoc);
      try {
        await AsyncStorage.setItem('weathergpt_mobile_location', JSON.stringify(nextLoc));
      } catch {}
      await refreshTelemetry(nextLoc);
      return true;
    } catch (err) {
      console.warn('GPS location acquisition notice:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const updateSelectedLocation = async (newLoc) => {
    setGpsActive(false);
    setLocation(newLoc);
    try {
      await AsyncStorage.setItem('weathergpt_mobile_location', JSON.stringify(newLoc));
    } catch {}
  };

  const authenticate = async (langCode = 'hi') => {
    try {
      await AsyncStorage.setItem('weathergpt_mobile_authenticated', 'true');
      await AsyncStorage.setItem('weathergpt_mobile_language', langCode);
    } catch {}
    setLanguage(langCode);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('weathergpt_mobile_authenticated');
    } catch {}
    setIsAuthenticated(false);
  };

  const updateLanguage = async (newLang) => {
    setLanguage(newLang);
    try {
      await AsyncStorage.setItem('weathergpt_mobile_language', newLang);
    } catch {}
  };

  const updateUserProfile = async (newProfile) => {
    setUserProfile(newProfile);
    try {
      await AsyncStorage.setItem('weathergpt_mobile_profile', newProfile);
    } catch {}
  };

  // Comprehensive Save All Settings Method
  const updateAllSettings = async ({
    profile,
    lang,
    unitSystem,
    notifs,
    sound,
    interval,
  }) => {
    if (profile) setUserProfile(profile);
    if (lang) setLanguage(lang);
    if (unitSystem) setUnits(unitSystem);
    if (notifs !== undefined) setNotificationsEnabled(notifs);
    if (sound !== undefined) setSoundEnabled(sound);
    if (interval) setTelemetryInterval(interval);

    try {
      await Promise.all([
        profile ? AsyncStorage.setItem('weathergpt_mobile_profile', profile) : null,
        lang ? AsyncStorage.setItem('weathergpt_mobile_language', lang) : null,
        unitSystem ? AsyncStorage.setItem('weathergpt_mobile_units', unitSystem) : null,
        notifs !== undefined ? AsyncStorage.setItem('weathergpt_mobile_notifications', String(notifs)) : null,
        sound !== undefined ? AsyncStorage.setItem('weathergpt_mobile_sound', String(sound)) : null,
        interval ? AsyncStorage.setItem('weathergpt_mobile_interval', interval) : null,
      ]);
    } catch (err) {
      console.warn('Failed to persist all settings:', err);
    }
  };

  return (
    <AppContext.Provider
      value={{
        isReady,
        isAuthenticated,
        authenticate,
        logout,
        language,
        updateLanguage,
        userProfile,
        updateUserProfile,
        location,
        setLocation: updateSelectedLocation,
        weather,
        risks,
        corridors,
        isLoading,
        refreshTelemetry,
        useGpsLocation,
        gpsActive,
        DISTRICTS,
        units,
        setUnits,
        notificationsEnabled,
        setNotificationsEnabled,
        soundEnabled,
        setSoundEnabled,
        telemetryInterval,
        setTelemetryInterval,
        mapFocusTarget,
        setMapFocusTarget,
        updateAllSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
