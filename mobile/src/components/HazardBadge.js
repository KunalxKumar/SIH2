import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

export function HazardBadge({ level = 'info', label }) {
  const getBadgeStyle = () => {
    switch (level?.toLowerCase()) {
      case 'critical':
      case 'red':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: colors.critical, border: colors.critical };
      case 'warning':
      case 'orange':
      case 'high':
        return { bg: 'rgba(249, 115, 22, 0.15)', text: colors.warning, border: colors.warning };
      case 'watch':
      case 'yellow':
      case 'moderate':
        return { bg: 'rgba(251, 191, 36, 0.15)', text: colors.watch, border: colors.watch };
      default:
        return { bg: 'rgba(16, 185, 129, 0.15)', text: colors.info, border: colors.info };
    }
  };

  const styleConfig = getBadgeStyle();

  return (
    <View style={[styles.badge, { backgroundColor: styleConfig.bg, borderColor: styleConfig.border }]}>
      <View style={[styles.dot, { backgroundColor: styleConfig.text }]} />
      <Text style={[styles.text, { color: styleConfig.text }]}>
        {label || level?.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 5,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
