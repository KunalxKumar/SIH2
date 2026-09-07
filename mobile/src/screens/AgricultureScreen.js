import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import {
  Sprout,
  Droplets,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Wind,
  SunMedium,
  ArrowRight,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { MetricCard } from '../components/MetricCard';
import { HazardBadge } from '../components/HazardBadge';
import { tapLight } from '../utils/haptics';

export function AgricultureScreen({ onNavigate }) {
  const { location, weather } = useApp();
  const cur = weather?.current || {};
  const humidity = cur.humidity_pct ?? 68;
  const precip = cur.precipitation_mm ?? 0;
  const wind = cur.wind_speed_kmh ?? 9;

  const soilMoisture = '0.36 m³/m³';
  const soilStatus = precip > 10 ? 'High Saturation' : 'Optimal Moisture';
  const sprayWindow = wind < 15 && precip < 2 ? 'Ideal Spray Window' : 'Postpone Spraying';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Title */}
      <View style={styles.headerBlock}>
        <Text style={styles.pageEyebrow}>AGRONOMIC & TERRACE ADVISORY</Text>
        <Text style={styles.pageTitle}>Agriculture Intelligence</Text>
        <Text style={styles.pageSub}>
          Terrace farm soil moisture, crop vulnerability, and microclimate directives for {location.name}.
        </Text>
      </View>

      {/* Main Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View style={styles.statusTitleWrap}>
            <Sprout size={18} color={colors.info} />
            <Text style={styles.statusTitle}>Terrace Crop Conditions</Text>
          </View>
          <HazardBadge level={precip > 15 ? 'warning' : 'info'} label={soilStatus} />
        </View>
        <Text style={styles.statusDetail}>
          Atmospheric humidity at {humidity}%. Terrace soil moisture is within healthy absorption limits. No waterlogging detected in valley plots.
        </Text>
      </View>

      {/* 2x2 Agri Metrics */}
      <View style={styles.grid}>
        <View style={styles.gridRow}>
          <MetricCard
            title="Topsoil Moisture"
            value="36"
            unit="%"
            subtitle="Root zone absorption"
            icon={Droplets}
            color={colors.info}
          />
          <MetricCard
            title="Spraying Window"
            value={wind < 15 ? 'FAVORABLE' : 'UNFAVORABLE'}
            subtitle={`Wind speed ${wind} km/h`}
            icon={Wind}
            color={wind < 15 ? colors.accentCyan : colors.warning}
          />
        </View>
        <View style={styles.gridRow}>
          <MetricCard
            title="Terrace Erosion"
            value="LOW"
            subtitle="Slope runoff controlled"
            icon={AlertTriangle}
            color={colors.info}
          />
          <MetricCard
            title="Solar Radiation"
            value="Moderate"
            subtitle="Photosynthesis index"
            icon={SunMedium}
            color={colors.watch}
          />
        </View>
      </View>

      {/* Crop Protection Guidance */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>REGIONAL CROP & AGRONOMIC DIRECTIVES</Text>

        <View style={styles.cropCard}>
          <Text style={styles.cropName}>Finger Millet (Mandua / Ragi / Millets)</Text>
          <Text style={styles.cropStatus}>Vegetative Growth Stage</Text>
          <View style={styles.directiveRow}>
            <CheckCircle2 size={14} color={colors.info} />
            <Text style={styles.directiveText}>
              Ensure contour bunds are fortified against rain surges. Postpone nitrogen top-dressing until showers clear.
            </Text>
          </View>
        </View>

        <View style={styles.cropCard}>
          <Text style={styles.cropName}>Horticulture, Fruits & Orchards</Text>
          <Text style={styles.cropStatus}>Fruiting & Ripening Phase</Text>
          <View style={styles.directiveRow}>
            <CheckCircle2 size={14} color={colors.info} />
            <Text style={styles.directiveText}>
              Scout for fungal spots in high humidity pockets. Clear organic mulch from tree trunks to prevent collar rot.
            </Text>
          </View>
        </View>

        <View style={styles.cropCard}>
          <Text style={styles.cropName}>Paddy & Grain Crops</Text>
          <Text style={styles.cropStatus}>Tillering & Panicle Stage</Text>
          <View style={styles.directiveRow}>
            <CheckCircle2 size={14} color={colors.info} />
            <Text style={styles.directiveText}>
              Maintain 3-5 cm water level. Drain excess water if continuous rainfall exceeds 25 mm within 12 hours.
            </Text>
          </View>
        </View>
      </View>

      {/* Ask Advisor CTA */}
      <TouchableOpacity
        style={styles.askBtn}
        onPress={() => {
          tapLight();
          if (onNavigate) {
            onNavigate('advisor', {
              query: `Provide agronomic spray windows, soil moisture thresholds, and harvest protection for crops in ${location.name}.`,
            });
          }
        }}
        activeOpacity={0.8}
      >
        <Text style={styles.askBtnText}>Ask AI Advisor for Custom Crop Plan</Text>
        <ArrowRight size={16} color="#FFFFFF" />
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
    gap: 16,
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 4,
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
  pageSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  statusDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  grid: {
    gap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  cropCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  cropName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  cropStatus: {
    fontSize: 11,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  directiveRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 4,
  },
  directiveText: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  askBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
    marginTop: 4,
  },
  askBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
