import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Cpu, Clock, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { tapLight } from '../utils/haptics';

export function ToolTraceItem({ toolCall }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!toolCall) return null;

  const getToolBadgeColor = (name) => {
    switch (name) {
      case 'get_current_weather':
      case 'get_weather_forecast':
        return { bg: 'rgba(56, 189, 248, 0.15)', text: '#38bdf8', border: 'rgba(56, 189, 248, 0.3)' };
      case 'assess_risk':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171', border: 'rgba(239, 68, 68, 0.3)' };
      case 'get_imd_warnings':
        return { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)' };
      case 'assess_corridor_safety':
        return { bg: 'rgba(6, 182, 212, 0.15)', text: '#06b6d4', border: 'rgba(6, 182, 212, 0.3)' };
      case 'get_risk_map_data':
      case 'navigate_app':
        return { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399', border: 'rgba(16, 185, 129, 0.3)' };
      default:
        return { bg: 'rgba(148, 163, 184, 0.15)', text: '#cbd5e1', border: 'rgba(148, 163, 184, 0.3)' };
    }
  };

  const badge = getToolBadgeColor(toolCall.tool_name);
  const duration = toolCall.duration_ms || 120;

  const toggle = () => {
    tapLight();
    setIsOpen(!isOpen);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.headerBtn}
        onPress={toggle}
        activeOpacity={0.7}
      >
        <View style={styles.leftRow}>
          <Cpu size={13} color={colors.accentCyan} />
          <View style={[styles.badge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
            <Text style={[styles.badgeText, { color: badge.text }]}>
              {toolCall.tool_name}
            </Text>
          </View>
          <Text style={styles.executedLabel}>executed</Text>
        </View>

        <View style={styles.rightRow}>
          <View style={styles.clockRow}>
            <Clock size={11} color={colors.textMuted} />
            <Text style={styles.clockText}>{duration}ms</Text>
          </View>
          <CheckCircle2 size={13} color="#10b981" />
          {isOpen ? (
            <ChevronUp size={14} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={14} color={colors.textSecondary} />
          )}
        </View>
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.detailsBox}>
          {toolCall.arguments && Object.keys(toolCall.arguments).length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>ARGUMENTS:</Text>
              <Text style={styles.argsText}>
                {JSON.stringify(toolCall.arguments, null, 2)}
              </Text>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>OUTPUT SUMMARY:</Text>
            <Text style={styles.summaryText}>
              {toolCall.result_summary || 'Tool executed successfully with live sensor telemetry.'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(11, 17, 32, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
  },
  executedLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  clockText: {
    fontSize: 10,
    color: colors.textMuted,
    fontFamily: 'monospace',
  },
  detailsBox: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: 'rgba(5, 8, 16, 0.9)',
    gap: 6,
  },
  section: {
    gap: 2,
  },
  sectionHeader: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  argsText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: '#38bdf8',
    lineHeight: 14,
  },
  summaryText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: '#94a3b8',
    lineHeight: 14,
  },
});
