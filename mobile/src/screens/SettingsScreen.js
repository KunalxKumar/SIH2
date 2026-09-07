import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  UserCheck,
  Globe2,
  Server,
  Trash2,
  LogOut,
  CheckCircle2,
  ShieldCheck,
  Bell,
  Volume2,
  Compass,
  Save,
  Check,
  RefreshCw,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { getApiBaseUrl, setApiBaseUrl, DEFAULT_API_URL } from '../api/client';
import { tapLight, tapMedium, tapSuccess } from '../utils/haptics';

const PERSONAS = [
  { id: 'traveler', label: 'Traveler / Pilgrim', desc: 'Highway transit, mountain pass clearance & safety' },
  { id: 'farmer', label: 'Farmer / Agronomist', desc: 'Terrace soil moisture, spray windows & crop resilience' },
  { id: 'authority', label: 'Disaster Authority / SDRF', desc: 'Discharge telemetry, evacuation thresholds & rescue' },
  { id: 'general', label: 'General Citizen', desc: 'Local weather telemetry, storm vigilance & daily precautions' },
  { id: 'logistics', label: 'Freight & Logistics', desc: 'Heavy transport routes, pass closures & fleet advisories' },
];

const LANGUAGES = [
  { code: 'hi', native: 'हिन्दी', label: 'Hindi' },
  { code: 'en', native: 'English', label: 'English' },
  { code: 'garh', native: 'गढ़वाली', label: 'Garhwali' },
  { code: 'kuma', native: 'कुमाऊँनी', label: 'Kumaoni' },
  { code: 'bn', native: 'বাংলা', label: 'Bengali' },
  { code: 'mr', native: 'मराठी', label: 'Marathi' },
  { code: 'ta', native: 'தமிழ்', label: 'Tamil' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', label: 'Punjabi' },
];

const INTERVALS = [
  { id: '5m', label: '5 min', desc: 'Intensive Watch' },
  { id: '15m', label: '15 min', desc: 'Recommended' },
  { id: '30m', label: '30 min', desc: 'Eco Mode' },
  { id: '1h', label: '1 hour', desc: 'Low Bandwidth' },
];

export function SettingsScreen() {
  const {
    userProfile,
    language,
    units,
    notificationsEnabled,
    soundEnabled,
    telemetryInterval,
    updateAllSettings,
    logout,
    refreshTelemetry,
  } = useApp();

  // Local draft states
  const [draftProfile, setDraftProfile] = useState(userProfile);
  const [draftLang, setDraftLang] = useState(language);
  const [draftUnits, setDraftUnits] = useState(units);
  const [draftNotifs, setDraftNotifs] = useState(notificationsEnabled);
  const [draftSound, setDraftSound] = useState(soundEnabled);
  const [draftInterval, setDraftInterval] = useState(telemetryInterval);
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);

  const [saveStatus, setSaveStatus] = useState(null); // 'saving' | 'saved' | null

  useEffect(() => {
    getApiBaseUrl().then((url) => setApiUrl(url));
  }, []);

  const hasUnsavedChanges =
    draftProfile !== userProfile ||
    draftLang !== language ||
    draftUnits !== units ||
    draftNotifs !== notificationsEnabled ||
    draftSound !== soundEnabled ||
    draftInterval !== telemetryInterval;

  // Real Save Settings Handler
  const handleSaveAllSettings = async () => {
    tapMedium();
    setSaveStatus('saving');

    try {
      await setApiBaseUrl(apiUrl);

      await updateAllSettings({
        profile: draftProfile,
        lang: draftLang,
        unitSystem: draftUnits,
        notifs: draftNotifs,
        sound: draftSound,
        interval: draftInterval,
      });

      tapSuccess();
      setSaveStatus('saved');
      refreshTelemetry();

      setTimeout(() => {
        setSaveStatus(null);
      }, 3500);
    } catch (err) {
      console.warn('Save settings notice:', err);
      setSaveStatus(null);
    }
  };

  const handleClearData = async () => {
    tapMedium();
    try {
      await AsyncStorage.removeItem('weathergpt_mobile_weather_cache');
      Alert.alert('Cache Cleared', 'Offline weather telemetry and cache reset successfully.');
    } catch {}
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Block with Save Button */}
      <View style={styles.headerBlock}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageEyebrow}>SYSTEM CONFIGURATION</Text>
            <Text style={styles.pageTitle}>Preferences & Setup</Text>
          </View>
          <TouchableOpacity
            style={[styles.topSaveBtn, hasUnsavedChanges && styles.topSaveBtnActive]}
            onPress={handleSaveAllSettings}
            activeOpacity={0.8}
          >
            <Save size={15} color="#FFFFFF" />
            <Text style={styles.topSaveBtnText}>
              {saveStatus === 'saving' ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.pageSub}>
          Customize your operational persona, advisory dialect, push notifications, and measurement standards.
        </Text>
      </View>

      {/* SUCCESS CONFIRMATION BANNER */}
      {saveStatus === 'saved' && (
        <View style={styles.savedBanner}>
          <CheckCircle2 size={18} color="#10B981" />
          <Text style={styles.savedBannerText}>Settings Saved & Applied System-Wide!</Text>
        </View>
      )}

      {/* 1. OPERATIONAL PERSONA */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <UserCheck size={16} color={colors.accentCyan} />
          <Text style={styles.sectionTitle}>Operational Persona Profile</Text>
        </View>

        {PERSONAS.map((p) => {
          const isSelected = draftProfile === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => {
                tapLight();
                setDraftProfile(p.id);
              }}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, isSelected && { color: colors.accentCyan }]}>
                  {p.label}
                </Text>
                <Text style={styles.cardDesc}>{p.desc}</Text>
              </View>
              {isSelected && <CheckCircle2 size={18} color={colors.accentCyan} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 2. ADVISORY LANGUAGE & DIALECT */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Globe2 size={16} color={colors.primaryLight} />
          <Text style={styles.sectionTitle}>Advisory Language & Regional Dialect</Text>
        </View>

        <View style={styles.langGrid}>
          {LANGUAGES.map((l) => {
            const isSelected = draftLang === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                style={[styles.langTile, isSelected && styles.langTileSelected]}
                onPress={() => {
                  tapLight();
                  setDraftLang(l.code);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.langTileNative, isSelected && { color: colors.accentCyan }]}>
                  {l.native}
                </Text>
                <Text style={styles.langTileLabel}>{l.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. MEASUREMENT STANDARDS & UNITS */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Compass size={16} color={colors.watch} />
          <Text style={styles.sectionTitle}>Measurement Standards</Text>
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Units System</Text>
            <Text style={styles.toggleDesc}>
              {draftUnits === 'metric' ? 'Metric (°C, km/h, mm, hPa)' : 'Imperial (°F, mph, in, inHg)'}
            </Text>
          </View>
          <View style={styles.unitPills}>
            <TouchableOpacity
              style={[styles.unitBtn, draftUnits === 'metric' && styles.unitBtnActive]}
              onPress={() => {
                tapLight();
                setDraftUnits('metric');
              }}
            >
              <Text style={[styles.unitBtnText, draftUnits === 'metric' && styles.unitBtnTextActive]}>
                Metric
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.unitBtn, draftUnits === 'imperial' && styles.unitBtnActive]}
              onPress={() => {
                tapLight();
                setDraftUnits('imperial');
              }}
            >
              <Text style={[styles.unitBtnText, draftUnits === 'imperial' && styles.unitBtnTextActive]}>
                Imperial
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 4. ALERTS & AUDIO FEEDBACK */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Bell size={16} color={colors.accentCyan} />
          <Text style={styles.sectionTitle}>Alerts & Speech Feedback</Text>
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Push Hazard Alerts</Text>
            <Text style={styles.toggleDesc}>Instant notifications for Red / Orange IMD alerts</Text>
          </View>
          <Switch
            value={draftNotifs}
            onValueChange={(val) => {
              tapLight();
              setDraftNotifs(val);
            }}
            trackColor={{ false: colors.surfaceRaised, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Voice Readout & Sound Cues</Text>
            <Text style={styles.toggleDesc}>Enable native speech synthesis and acoustic feedback</Text>
          </View>
          <Switch
            value={draftSound}
            onValueChange={(val) => {
              tapLight();
              setDraftSound(val);
            }}
            trackColor={{ false: colors.surfaceRaised, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* 5. TELEMETRY POLLING INTERVAL */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <RefreshCw size={16} color={colors.accentCyan} />
          <Text style={styles.sectionTitle}>Background Telemetry Sync Rate</Text>
        </View>

        <View style={styles.intervalGrid}>
          {INTERVALS.map((item) => {
            const isSelected = draftInterval === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.intervalCard, isSelected && styles.intervalCardSelected]}
                onPress={() => {
                  tapLight();
                  setDraftInterval(item.id);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.intervalLabel, isSelected && { color: colors.accentCyan }]}>
                  {item.label}
                </Text>
                <Text style={styles.intervalDesc}>{item.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 6. BACKEND FASTAPI ENDPOINT */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Server size={16} color={colors.watch} />
          <Text style={styles.sectionTitle}>FastAPI Server Endpoint</Text>
        </View>

        <View style={styles.apiBox}>
          <Text style={styles.apiLabel}>Backend Base URL (LAN / Wi-Fi IP)</Text>
          <TextInput
            style={styles.apiInput}
            value={apiUrl}
            onChangeText={setApiUrl}
            placeholder="http://192.168.29.220:8000/api/v1"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      {/* PRIMARY SAVE & IMPLEMENT BUTTON */}
      <TouchableOpacity
        style={styles.bigSaveBtn}
        onPress={handleSaveAllSettings}
        activeOpacity={0.8}
      >
        <Save size={18} color="#FFFFFF" />
        <Text style={styles.bigSaveBtnText}>
          {saveStatus === 'saving' ? 'Applying All Preferences...' : 'Save & Implement Settings'}
        </Text>
      </TouchableOpacity>

      {/* SYSTEM MAINTENANCE ACTIONS */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.dangerRow}
          onPress={handleClearData}
          activeOpacity={0.7}
        >
          <Trash2 size={16} color={colors.textMuted} />
          <Text style={styles.dangerRowText}>Clear Offline Telemetry Cache</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.dangerRow, { borderBottomWidth: 0 }]}
          onPress={() => {
            tapMedium();
            logout();
          }}
          activeOpacity={0.7}
        >
          <LogOut size={16} color={colors.critical} />
          <Text style={[styles.dangerRowText, { color: colors.critical }]}>
            Switch User / Re-run Voice Onboarding
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    gap: 18,
    paddingBottom: 40,
  },
  headerBlock: {
    gap: 6,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  topSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  topSaveBtnActive: {
    backgroundColor: '#0284C7',
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  topSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  pageSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 10,
    padding: 12,
  },
  savedBannerText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 4,
  },
  cardSelected: {
    borderColor: colors.accentCyan,
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  cardDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  langTile: {
    width: '48%',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  langTileSelected: {
    borderColor: colors.accentCyan,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  langTileNative: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  langTileLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  toggleDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  unitPills: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  unitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  unitBtnActive: {
    backgroundColor: colors.primary,
  },
  unitBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  unitBtnTextActive: {
    color: '#FFFFFF',
  },
  intervalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  intervalCard: {
    width: '48%',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  intervalCardSelected: {
    borderColor: colors.accentCyan,
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
  },
  intervalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  intervalDesc: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  apiBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  apiLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  apiInput: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 13,
  },
  bigSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  bigSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceRaised,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 6,
  },
  dangerRowText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
