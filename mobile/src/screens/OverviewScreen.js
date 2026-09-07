import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import {
  CloudRain,
  Wind,
  Droplets,
  Gauge,
  SunMedium,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Map as MapIcon,
  Bot,
  Compass,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { MetricCard } from '../components/MetricCard';
import { HazardBadge } from '../components/HazardBadge';
import { tapLight, tapMedium } from '../utils/haptics';

export function OverviewScreen({ onNavigate }) {
  const { weather, location, risks, corridors, isLoading, refreshTelemetry, units } = useApp();
  const cur = weather?.current || {};

  const tempC = Math.round(cur.temperature_c ?? 24);
  const feelsLikeC = Math.round(cur.feels_like_c ?? 25);
  const windKmh = Math.round(cur.wind_speed_kmh ?? 8);

  const isImperial = units === 'imperial';
  const temp = isImperial ? Math.round((tempC * 9) / 5 + 32) : tempC;
  const feelsLike = isImperial ? Math.round((feelsLikeC * 9) / 5 + 32) : feelsLikeC;
  const tempUnit = isImperial ? '°F' : '°C';
  const wind = isImperial ? Math.round(windKmh * 0.621371) : windKmh;
  const windUnit = isImperial ? 'mph' : 'km/h';

  const humidity = Math.round(cur.humidity_pct ?? 65);
  const precip = cur.precipitation_mm ?? 0;
  const precipProb = cur.precipitation_probability_pct ?? 20;
  const pressure = Math.round(cur.pressure_hpa ?? 1010);
  const cloudCover = cur.cloud_cover_pct ?? 25;

  const imdAlertLevel = cur.imd_alert_level || 'Green (Normal)';
  const imdWarning =
    cur.imd_warning ||
    `Atmospheric stability across ${location.name} remains within nominal operational thresholds. All transit arteries clear.`;

  const isMountain = location?.zone === 'mountain' || (location?.elevation && parseInt(location.elevation) > 800);
  const isCoastal = location?.zone === 'coastal';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
          onRefresh={refreshTelemetry}
          tintColor={colors.accentCyan}
          colors={[colors.accentCyan]}
        />
      }
    >
      {/* IMD Bulletin Banner */}
      <View style={styles.imdCard}>
        <View style={styles.imdHeader}>
          <View style={styles.imdTitleWrap}>
            <ShieldCheck size={16} color={colors.accentCyan} />
            <Text style={styles.imdTitle}>Official IMD Warning Bulletin</Text>
          </View>
          <HazardBadge
            level={imdAlertLevel.includes('Red') ? 'critical' : imdAlertLevel.includes('Orange') ? 'warning' : 'info'}
            label={imdAlertLevel}
          />
        </View>
        <Text style={styles.imdDetail}>{imdWarning}</Text>
      </View>

      {/* Hero Weather Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationTitle}>{location.name}</Text>
            <Text style={styles.locationSub}>
              {location.state ? `${location.state} • ` : ''}Elevation {location.elevation || 'Nominal'}
            </Text>
          </View>
          <View style={styles.conditionTag}>
            <Text style={styles.conditionText}>
              {precip > 5 ? 'Heavy Showers' : precip > 0 ? 'Light Rain' : 'Partly Cloudy'}
            </Text>
          </View>
        </View>

        <View style={styles.tempRow}>
          <Text style={styles.tempValue}>{temp}°</Text>
          <View style={styles.tempMeta}>
            <Text style={styles.tempFeels}>Feels like {feelsLike}{tempUnit}</Text>
            <View style={styles.precipRow}>
              <CloudRain size={13} color={colors.primaryLight} />
              <Text style={styles.precipText}>{precipProb}% rain probability ({precip} mm)</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Contextual Hazard Telemetry Adapted to Terrain */}
      <View style={styles.hazardSection}>
        <Text style={styles.sectionHeading}>RAPID HAZARD TELEMETRY</Text>
        <View style={styles.hazardRow}>
          <View style={styles.hazardTile}>
            <Text style={styles.hazardTileTitle}>
              {isMountain ? 'Landslide Risk' : isCoastal ? 'Storm Surge' : 'Urban Drainage'}
            </Text>
            <Text style={styles.hazardTileScore}>
              {risks[0]?.severity?.toUpperCase() || 'MODERATE'}
            </Text>
            <Text style={styles.hazardTileSub}>
              {isMountain ? 'Slope moisture steady' : isCoastal ? 'Wave height nominal' : 'Culverts clear'}
            </Text>
          </View>
          <View style={styles.hazardTile}>
            <Text style={styles.hazardTileTitle}>
              {isMountain ? 'Catchment Flood' : isCoastal ? 'Tidal Warning' : 'Flash Inundation'}
            </Text>
            <Text style={styles.hazardTileScore}>LOW / WATCH</Text>
            <Text style={styles.hazardTileSub}>Safe discharge</Text>
          </View>
          <View style={styles.hazardTile}>
            <Text style={styles.hazardTileTitle}>
              {isMountain ? 'Cloudburst Index' : 'Convective Storm'}
            </Text>
            <Text style={styles.hazardTileScore}>NORMAL</Text>
            <Text style={styles.hazardTileSub}>CAPE stable</Text>
          </View>
        </View>
      </View>

      {/* 2x2 Atmospheric Telemetry Grid */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricRow}>
          <MetricCard
            title="Wind Speed"
            value={wind}
            unit={windUnit}
            subtitle="Local surface vector"
            icon={Wind}
            color={colors.primaryLight}
          />
          <MetricCard
            title="Relative Humidity"
            value={humidity}
            unit="%"
            subtitle="Atmospheric moisture"
            icon={Droplets}
            color={colors.accentCyan}
          />
        </View>
        <View style={styles.metricRow}>
          <MetricCard
            title="Barometer"
            value={pressure}
            unit="hPa"
            subtitle="Calibrated pressure"
            icon={Gauge}
            color="#A78BFA"
          />
          <MetricCard
            title="Cloud Cover"
            value={cloudCover}
            unit="%"
            subtitle="Satellite reflectivity"
            icon={SunMedium}
            color={colors.watch}
          />
        </View>
      </View>

      {/* Quick Action: Open Interactive GIS Risk Map */}
      <TouchableOpacity
        style={styles.mapShortcutCard}
        onPress={() => {
          tapMedium();
          if (onNavigate) onNavigate('risk');
        }}
        activeOpacity={0.8}
      >
        <View style={styles.mapIconWrap}>
          <MapIcon size={20} color="#34D399" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.mapShortcutTitle}>Interactive Spatial Risk Map</Text>
          <Text style={styles.mapShortcutSub}>
            Inspect full-screen Leaflet GIS layers, satellite imagery, and highway corridors.
          </Text>
        </View>
        <ArrowRight size={16} color="#34D399" />
      </TouchableOpacity>

      {/* AI Advisor Shortcut */}
      <TouchableOpacity
        style={styles.advisorShortcut}
        onPress={() => {
          tapMedium();
          if (onNavigate) onNavigate('advisor');
        }}
        activeOpacity={0.8}
      >
        <View style={styles.advisorIconWrap}>
          <Bot size={20} color="#38BDF8" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.advisorShortcutTitle}>Consult AI Decision Advisor</Text>
          <Text style={styles.advisorShortcutSub}>
            Voice queries, personalized hazard briefings, and highway pass clearance.
          </Text>
        </View>
        <View style={styles.advisorBtnIcon}>
          <ArrowRight size={16} color="#FFFFFF" />
        </View>
      </TouchableOpacity>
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
    gap: 14,
    paddingBottom: 32,
  },
  imdCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  imdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  imdTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  imdTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  imdDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  heroCard: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  locationTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  locationSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  conditionTag: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  conditionText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accentCyan,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  tempValue: {
    fontSize: 48,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1,
  },
  tempMeta: {
    gap: 4,
  },
  tempFeels: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  precipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  precipText: {
    fontSize: 11,
    color: colors.primaryLight,
  },
  hazardSection: {
    gap: 8,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  hazardRow: {
    flexDirection: 'row',
    gap: 8,
  },
  hazardTile: {
    flex: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  hazardTileTitle: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
  },
  hazardTileScore: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.warning,
    marginTop: 2,
  },
  hazardTileSub: {
    fontSize: 9,
    color: colors.textSecondary,
  },
  metricsGrid: {
    gap: 10,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 10,
  },
  mapShortcutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: 14,
    padding: 14,
  },
  mapIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapShortcutTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mapShortcutSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  advisorShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  advisorIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  advisorShortcutTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  advisorShortcutSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  advisorBtnIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
