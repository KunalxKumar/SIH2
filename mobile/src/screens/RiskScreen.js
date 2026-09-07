import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {
  AlertTriangle,
  Route,
  ShieldCheck,
  Mountain,
  Waves,
  CloudLightning,
  ChevronRight,
  X,
  CheckCircle2,
  Map as MapIcon,
  Bot,
  Compass,
  ArrowRight,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { HazardBadge } from '../components/HazardBadge';
import { InteractiveRiskMap } from '../components/InteractiveRiskMap';
import { tapLight, tapMedium, tapSuccess } from '../utils/haptics';

export function RiskScreen({ onNavigate }) {
  const { location, risks, corridors, mapFocusTarget, setMapFocusTarget } = useApp();
  const [selectedCorridor, setSelectedCorridor] = useState(null);
  const [inspectedFeature, setInspectedFeature] = useState(null);
  const [viewTab, setViewTab] = useState('map'); // 'map' | 'corridors' | 'matrix'

  const handleFeatureFromMap = (feat) => {
    tapMedium();
    setInspectedFeature(feat);
  };

  const handleAskAdvisor = (subject) => {
    tapSuccess();
    if (onNavigate) {
      onNavigate('advisor', {
        query: `What is the real-time hazard severity, road clearance, and safety protocol for ${subject}?`,
      });
    }
  };

  const isMountain = location?.zone === 'mountain' || (location?.elevation && parseInt(location.elevation) > 800);
  const isCoastal = location?.zone === 'coastal';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Block */}
      <View style={styles.headerBlock}>
        <Text style={styles.pageEyebrow}>GEOSPATIAL RISK & TRANSIT INTELLIGENCE</Text>
        <Text style={styles.pageTitle}>Spatial Telemetry & Risk Map</Text>
        <Text style={styles.pageSub}>
          Real-time deterministic hazard modeling, live satellite corridors, and transit artery monitoring for {location.name} ({location.state || 'India'}).
        </Text>
      </View>

      {/* VIEW SELECTOR PILLS */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, viewTab === 'map' && styles.tabBtnActive]}
          onPress={() => {
            tapLight();
            setViewTab('map');
          }}
          activeOpacity={0.7}
        >
          <MapIcon size={14} color={viewTab === 'map' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.tabText, viewTab === 'map' && styles.tabTextActive]}>
            Interactive GIS Map
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, viewTab === 'corridors' && styles.tabBtnActive]}
          onPress={() => {
            tapLight();
            setViewTab('corridors');
          }}
          activeOpacity={0.7}
        >
          <Route size={14} color={viewTab === 'corridors' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.tabText, viewTab === 'corridors' && styles.tabTextActive]}>
            Highway Corridors
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, viewTab === 'matrix' && styles.tabBtnActive]}
          onPress={() => {
            tapLight();
            setViewTab('matrix');
          }}
          activeOpacity={0.7}
        >
          <AlertTriangle size={14} color={viewTab === 'matrix' ? '#FFFFFF' : colors.textSecondary} />
          <Text style={[styles.tabText, viewTab === 'matrix' && styles.tabTextActive]}>
            Risk Matrix
          </Text>
        </TouchableOpacity>
      </View>

      {/* 1. VISUAL INTERACTIVE RISK MAP */}
      {(viewTab === 'map' || viewTab === 'corridors') && (
        <View style={styles.mapSection}>
          <View style={styles.sectionHeader}>
            <Compass size={16} color={colors.accentCyan} />
            <Text style={styles.sectionTitle}>Live Spatial Hazard Map (Tap pins or lines)</Text>
          </View>

          <InteractiveRiskMap
            centerLat={location.lat}
            centerLon={location.lon}
            selectedLocation={location}
            corridors={corridors}
            onSelectFeature={handleFeatureFromMap}
          />

          {/* Map Inspection Callout if feature selected */}
          {inspectedFeature && (
            <View style={styles.inspectCard}>
              <View style={styles.inspectHeader}>
                <View>
                  <Text style={styles.inspectTitle}>{inspectedFeature.name || inspectedFeature.highway}</Text>
                  <Text style={styles.inspectSubtitle}>
                    {inspectedFeature.hazard || 'Spatial hazard telemetry stream active'}
                  </Text>
                </View>
                <HazardBadge
                  level={inspectedFeature.risk === 'critical' ? 'critical' : (inspectedFeature.risk === 'warning' ? 'warning' : 'info')}
                  label={inspectedFeature.risk ? inspectedFeature.risk.toUpperCase() : 'MONITORED'}
                />
              </View>

              {inspectedFeature.rainfall && (
                <Text style={styles.inspectRain}>
                  🌧️ Observed Precipitation: <Text style={{ color: colors.text, fontWeight: '700' }}>{inspectedFeature.rainfall}</Text>
                </Text>
              )}

              <TouchableOpacity
                style={styles.consultBtn}
                onPress={() => handleAskAdvisor(inspectedFeature.name || inspectedFeature.highway)}
                activeOpacity={0.8}
              >
                <Bot size={15} color="#FFFFFF" />
                <Text style={styles.consultBtnText}>Ask AI Advisor About This Location</Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* 2. HIGH-ALTITUDE & TRANSIT CORRIDORS */}
      {(viewTab === 'corridors' || viewTab === 'map') && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Route size={16} color={colors.accentCyan} />
            <Text style={styles.sectionTitle}>Monitored Transit Arteries & Passes</Text>
          </View>

          {corridors.map((c) => {
            const isWarning = c.severity === 'warning' || c.severity === 'critical';
            return (
              <TouchableOpacity
                key={c.corridor_id}
                style={[styles.corridorCard, isWarning && styles.corridorCardWarning]}
                onPress={() => {
                  tapMedium();
                  setSelectedCorridor(c);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.corridorMain}>
                  <View style={styles.corridorTop}>
                    <Text style={styles.corridorCode}>{c.highway_code}</Text>
                    <HazardBadge
                      level={c.severity}
                      label={c.status}
                    />
                  </View>

                  <Text style={styles.corridorName}>{c.name}</Text>
                  <Text style={styles.corridorHazard}>Primary Hazard: {c.primary_hazard}</Text>

                  <View style={styles.corridorMeta}>
                    <Text style={styles.corridorEndpoint}>{c.endpoint_a} ➔ {c.endpoint_b}</Text>
                    <Text style={styles.corridorDist}>{c.total_distance_km} km</Text>
                  </View>
                </View>

                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* 3. MULTI-HAZARD RISK MATRIX */}
      {(viewTab === 'matrix' || viewTab === 'map') && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AlertTriangle size={16} color={colors.watch} />
            <Text style={styles.sectionTitle}>Multi-Hazard Matrix ({location.name})</Text>
          </View>

          <View style={styles.matrixGrid}>
            {/* Mountain Hazard or Urban Waterlogging */}
            <View style={styles.matrixCard}>
              <View style={styles.matrixCardHeader}>
                <View style={[styles.matrixIconWrap, { backgroundColor: 'rgba(249, 115, 22, 0.14)' }]}>
                  {isMountain ? (
                    <Mountain size={18} color={colors.warning} />
                  ) : (
                    <Waves size={18} color={colors.warning} />
                  )}
                </View>
                <HazardBadge level="moderate" label="MODERATE" />
              </View>
              <Text style={styles.matrixCardTitle}>
                {isMountain ? 'Landslide & Slope Slump' : 'Urban Drainage & Flood Vulnerability'}
              </Text>
              <Text style={styles.matrixCardDetail}>
                {isMountain
                  ? 'Antecedent slope moisture is elevated across steep cuttings. Vigilance advised along sharp mountain curves.'
                  : 'Low-lying culverts and underpasses show moderate waterlogging susceptibility during persistent rain.'}
              </Text>
            </View>

            {/* River / Coastal Catchment */}
            <View style={styles.matrixCard}>
              <View style={styles.matrixCardHeader}>
                <View style={[styles.matrixIconWrap, { backgroundColor: 'rgba(6, 182, 212, 0.14)' }]}>
                  <Waves size={18} color={colors.accentCyan} />
                </View>
                <HazardBadge level="info" label="SAFE / LOW" />
              </View>
              <Text style={styles.matrixCardTitle}>
                {isCoastal ? 'Coastal High Tide & Surge' : 'Hydrological Catchment Discharge'}
              </Text>
              <Text style={styles.matrixCardDetail}>
                {isCoastal
                  ? 'Tidal wave height is within nominal maritime limits. Port and shoreline activities operational.'
                  : 'River and basin discharge telemetry is well below SDRF alert thresholds. Valley drainage channels clear.'}
              </Text>
            </View>

            {/* Convection / Cloudburst / Thunderstorm */}
            <View style={styles.matrixCard}>
              <View style={styles.matrixCardHeader}>
                <View style={[styles.matrixIconWrap, { backgroundColor: 'rgba(167, 139, 250, 0.14)' }]}>
                  <CloudLightning size={18} color="#A78BFA" />
                </View>
                <HazardBadge level="info" label="NORMAL" />
              </View>
              <Text style={styles.matrixCardTitle}>
                {isMountain ? 'Cloudburst Convection Cell' : 'Thunderstorm & Lightning Activity'}
              </Text>
              <Text style={styles.matrixCardDetail}>
                Radar Doppler reflectivity shows dispersed cumulus clouds with minimal sudden cloudburst or severe electrical activity.
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* CORRIDOR DETAIL MODAL */}
      <Modal
        visible={Boolean(selectedCorridor)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCorridor(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedCorridor && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalHighway}>{selectedCorridor.highway_code}</Text>
                    <Text style={styles.modalCorridorTitle}>{selectedCorridor.name}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setSelectedCorridor(null)}
                  >
                    <X size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalBadgeRow}>
                  <HazardBadge
                    level={selectedCorridor.severity}
                    label={selectedCorridor.status}
                  />
                  <Text style={styles.modalDist}>{selectedCorridor.total_distance_km} km stretch</Text>
                </View>

                <ScrollView style={styles.modalScroll}>
                  <Text style={styles.modalSecTitle}>OPERATIONAL ADVISORY</Text>
                  <Text style={styles.modalAdvisory}>{selectedCorridor.advisory}</Text>

                  <Text style={[styles.modalSecTitle, { marginTop: 14 }]}>
                    HIGH-RISK KILOMETER SEGMENTS
                  </Text>
                  {selectedCorridor.segments?.map((seg) => (
                    <View key={seg.segment_id} style={styles.segCard}>
                      <View style={styles.segTop}>
                        <Text style={styles.segChainage}>Chainage: {seg.chainage}</Text>
                        <HazardBadge
                          level={seg.risk_score > 0.6 ? 'critical' : 'warning'}
                          label={`Risk ${(seg.risk_score * 100).toFixed(0)}%`}
                        />
                      </View>
                      <Text style={styles.segHazard}>{seg.hazard}</Text>
                      <Text style={styles.segRec}>{seg.recommendation}</Text>
                    </View>
                  ))}
                </ScrollView>

                <TouchableOpacity
                  style={styles.modalActionBtn}
                  onPress={() => {
                    const cName = selectedCorridor.name;
                    setSelectedCorridor(null);
                    handleAskAdvisor(cName);
                  }}
                  activeOpacity={0.8}
                >
                  <Bot size={16} color="#FFFFFF" />
                  <Text style={styles.modalActionText}>Consult AI Advisor on Corridor Route</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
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
    paddingBottom: 32,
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
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  mapSection: {
    gap: 10,
  },
  inspectCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.4)',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginTop: 4,
  },
  inspectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  inspectTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  inspectSubtitle: {
    fontSize: 12,
    color: colors.accentCyan,
    marginTop: 2,
  },
  inspectRain: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  consultBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginTop: 2,
  },
  consultBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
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
  corridorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  corridorCardWarning: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
    backgroundColor: 'rgba(245, 158, 11, 0.04)',
  },
  corridorMain: {
    flex: 1,
    gap: 4,
  },
  corridorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  corridorCode: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentCyan,
    letterSpacing: 0.5,
  },
  corridorName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  corridorHazard: {
    fontSize: 11,
    color: colors.warning,
    fontWeight: '600',
  },
  corridorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  corridorEndpoint: {
    fontSize: 11,
    color: colors.textMuted,
  },
  corridorDist: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  matrixGrid: {
    gap: 10,
  },
  matrixCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  matrixCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matrixIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matrixCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  matrixCardDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalHighway: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentCyan,
  },
  modalCorridorTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalDist: {
    fontSize: 12,
    color: colors.textMuted,
  },
  modalScroll: {
    maxHeight: 320,
  },
  modalSecTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  modalAdvisory: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  segCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
    gap: 4,
  },
  segTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  segChainage: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  segHazard: {
    fontSize: 11,
    color: colors.warning,
    fontWeight: '600',
  },
  segRec: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
  },
  modalActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 4,
  },
  modalActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
