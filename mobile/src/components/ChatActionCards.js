import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Map,
  AlertTriangle,
  Route,
  Bell,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { tapLight, tapMedium } from '../utils/haptics';

export function ChatActionCards({ cards, onNavigate }) {
  if (!cards || cards.length === 0) return null;

  return (
    <View style={styles.container}>
      {cards.map((card, idx) => {
        // 1. SPATIAL RISK MAP LINK
        if (card.card_type === 'map_link') {
          return (
            <View key={idx} style={[styles.cardBase, styles.cardMapLink]}>
              <View style={styles.cardHeader}>
                <View style={[styles.iconWrap, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }]}>
                  <Map size={18} color="#34d399" />
                </View>
                <View style={styles.headerTextWrap}>
                  <Text style={styles.cardTitle}>{card.title || '🗺️ Spatial Risk Map'}</Text>
                  <Text style={[styles.cardSubtitle, { color: '#a7f3d0' }]}>
                    {card.description || 'Live spatial polygons with real-time hazard severity shading.'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#10b981' }]}
                onPress={() => {
                  tapMedium();
                  if (onNavigate) {
                    onNavigate('risk', { type: 'all', target: card.target });
                  }
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnText}>{card.action_label || 'Open GIS Map'}</Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          );
        }

        // 2. DETERMINISTIC RISK ASSESSMENT
        if (card.card_type === 'risk') {
          const probPct = Math.round((card.content?.probability ?? 0.2) * 100);
          const hazard = card.content?.hazard_type || 'hazard';
          const district = card.content?.district;
          const isElevated = probPct >= 50;

          return (
            <View
              key={idx}
              style={[
                styles.cardBase,
                isElevated ? styles.cardRiskElevated : styles.cardRiskModerate,
              ]}
            >
              <View style={styles.cardHeaderWithBadge}>
                <View style={styles.titleRow}>
                  <AlertTriangle size={16} color={isElevated ? '#f87171' : '#fbbf24'} />
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {card.title || `⚠️ ${hazard.toUpperCase()} Assessment`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.probBadge,
                    { backgroundColor: isElevated ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)' },
                  ]}
                >
                  <Text
                    style={[
                      styles.probBadgeText,
                      { color: isElevated ? '#fca5a5' : '#fde68a' },
                    ]}
                  >
                    {probPct}% Probability
                  </Text>
                </View>
              </View>

              <Text style={[styles.cardDesc, { color: isElevated ? '#fecaca' : '#fef3c7' }]}>
                {card.content?.advisory || card.description || 'Elevated natural hazard risk detected. Exercise vigilance on slopes.'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.outlineBtn,
                  {
                    borderColor: isElevated ? 'rgba(239, 68, 68, 0.5)' : 'rgba(245, 158, 11, 0.5)',
                    backgroundColor: isElevated ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                  },
                ]}
                onPress={() => {
                  tapMedium();
                  if (onNavigate) {
                    onNavigate('risk', {
                      type: 'district',
                      name: district,
                      district: district,
                      hazard: hazard,
                      target: district,
                    });
                  }
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.outlineBtnText}>
                  {card.action_label || (district ? `Inspect ${district} on GIS Map` : 'Inspect on GIS Map')}
                </Text>
                <ExternalLink size={13} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          );
        }

        // 3. SAFEROUTE AI TRANSIT CORRIDOR CARD
        if (card.card_type === 'corridor_safety' || card.card_type === 'corridor') {
          const corridorId = card.content?.corridor_id || card.target || 'badrinath_nh58';
          const safety = card.content?.overall_safety || 'Operational';
          const windowText = card.content?.recommended_departure_window || 'Check live updates';

          return (
            <View key={idx} style={[styles.cardBase, styles.cardCorridor]}>
              <View style={styles.cardHeaderWithBadge}>
                <View style={styles.titleRow}>
                  <Route size={16} color="#38bdf8" />
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {card.title || '🛣️ SafeRoute AI Transit Corridor'}
                  </Text>
                </View>
                <View style={[styles.probBadge, { backgroundColor: 'rgba(2, 132, 199, 0.3)' }]}>
                  <Text style={[styles.probBadgeText, { color: '#bae6fd' }]}>{safety}</Text>
                </View>
              </View>

              <Text style={styles.windowNotice}>
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Departure Window: </Text>
                {windowText}
              </Text>

              <Text style={styles.corridorDesc}>
                {card.description || 'Segment-by-segment telemetry evaluation active with SDRF relief shelter checkpoints.'}
              </Text>

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#0284c7' }]}
                onPress={() => {
                  tapMedium();
                  if (onNavigate) {
                    onNavigate('risk', { type: 'corridor', corridor_id: corridorId, target: corridorId });
                  }
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnText}>{card.action_label || 'Inspect Corridor on GIS Map'}</Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          );
        }

        // 4. CONTEXTUAL ADVISORY CARD
        if (card.card_type === 'advisory') {
          const bullets = Array.isArray(card.content?.bullets) ? card.content.bullets : [];
          const profile = card.content?.profile || 'Citizen';

          return (
            <View key={idx} style={[styles.cardBase, styles.cardAdvisory]}>
              <View style={styles.titleRow}>
                <ShieldCheck size={16} color="#818cf8" />
                <Text style={styles.cardTitle}>
                  {card.title || `📋 Contextual Advisory (${profile})`}
                </Text>
              </View>

              {bullets.length > 0 ? (
                <View style={styles.bulletList}>
                  {bullets.map((b, bIdx) => (
                    <View key={bIdx} style={styles.bulletItem}>
                      <View style={[styles.bulletDot, { backgroundColor: '#818cf8' }]} />
                      <Text style={styles.bulletText}>{b}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={[styles.cardDesc, { color: '#e0e7ff' }]}>
                  {card.content?.advisory || card.description}
                </Text>
              )}

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.outlineBtn, { borderColor: 'rgba(129, 140, 248, 0.4)', backgroundColor: 'rgba(99, 102, 241, 0.2)' }]}
                  onPress={() => {
                    tapMedium();
                    if (onNavigate) onNavigate('risk', { filter: 'alerts' });
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.outlineBtnText}>View All Alerts</Text>
                  <ArrowRight size={13} color="#FFFFFF" />
                </TouchableOpacity>

                {profile.toLowerCase().includes('farmer') && (
                  <TouchableOpacity
                    style={[styles.outlineBtn, { borderColor: 'rgba(16, 185, 129, 0.4)', backgroundColor: 'rgba(16, 185, 129, 0.2)' }]}
                    onPress={() => {
                      tapMedium();
                      if (onNavigate) onNavigate('agriculture', card.content);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.outlineBtnText, { color: '#6ee7b7' }]}>Crop Advisory</Text>
                    <ExternalLink size={13} color="#6ee7b7" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }

        // 5. OFFICIAL IMD WARNING ALERT CARD
        if (card.card_type === 'alert') {
          const alertLevel = card.content?.warning_level || 'Official Bulletin';
          const isHigh = alertLevel.toLowerCase().includes('red') || alertLevel.toLowerCase().includes('orange');

          return (
            <View
              key={idx}
              style={[
                styles.cardBase,
                isHigh ? styles.cardAlertHigh : styles.cardAlertModerate,
              ]}
            >
              <View style={styles.cardHeaderWithBadge}>
                <View style={styles.titleRow}>
                  <Bell size={16} color={isHigh ? '#f87171' : '#fbbf24'} />
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {card.title || `📢 IMD Alert: ${alertLevel}`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.probBadge,
                    { backgroundColor: isHigh ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)' },
                  ]}
                >
                  <Text
                    style={[
                      styles.probBadgeText,
                      { color: isHigh ? '#fca5a5' : '#fde68a' },
                    ]}
                  >
                    {alertLevel}
                  </Text>
                </View>
              </View>

              <Text style={[styles.cardDesc, { color: '#e2e8f0' }]}>
                {card.content?.hazard_summary || card.content?.bulletin || card.description || 'Active official meteorological alert issued by IMD.'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.outlineBtn,
                  {
                    borderColor: isHigh ? 'rgba(239, 68, 68, 0.5)' : 'rgba(245, 158, 11, 0.5)',
                    backgroundColor: isHigh ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                  },
                ]}
                onPress={() => {
                  tapMedium();
                  if (onNavigate) onNavigate('risk', { filter: 'alerts' });
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.outlineBtnText}>Inspect Alert Bulletin</Text>
                <ExternalLink size={13} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          );
        }

        // Generic fallback card
        return (
          <View key={idx} style={[styles.cardBase, styles.cardCorridor]}>
            <Text style={styles.cardTitle}>{card.title || 'Telemetry Directive'}</Text>
            <Text style={styles.cardDesc}>{card.description || 'Actionable insight from WeatherGPT agent.'}</Text>
            {card.action_label && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  tapMedium();
                  if (onNavigate) onNavigate('risk', { target: card.target });
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnText}>{card.action_label}</Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginTop: 8,
  },
  cardBase: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  cardMapLink: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  cardRiskElevated: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  cardRiskModerate: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  cardCorridor: {
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  cardAdvisory: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    borderColor: 'rgba(129, 140, 248, 0.35)',
  },
  cardAlertHigh: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  cardAlertModerate: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardHeaderWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  cardSubtitle: {
    fontSize: 10,
    marginTop: 2,
    lineHeight: 14,
  },
  probBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  probBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardDesc: {
    fontSize: 11,
    lineHeight: 16,
  },
  windowNotice: {
    fontSize: 11,
    color: '#cbd5e1',
  },
  corridorDesc: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 15,
  },
  bulletList: {
    gap: 4,
    marginVertical: 2,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginLeft: 2,
  },
  bulletDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 6,
  },
  bulletText: {
    flex: 1,
    fontSize: 11,
    color: '#e0e7ff',
    lineHeight: 15,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  outlineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
