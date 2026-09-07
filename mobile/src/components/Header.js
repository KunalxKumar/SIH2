import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
} from 'react-native';
import {
  ShieldAlert,
  Navigation,
  MapPin,
  ChevronDown,
  RefreshCw,
  X,
  Search,
  CheckCircle2,
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { tapLight, tapMedium, tapSuccess } from '../utils/haptics';

export function Header() {
  const {
    location,
    setLocation,
    useGpsLocation,
    isLoading,
    refreshTelemetry,
    DISTRICTS,
    gpsActive,
  } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDistricts = useMemo(() => {
    if (!searchQuery.trim()) return DISTRICTS;
    const q = searchQuery.toLowerCase().trim();
    return DISTRICTS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.state && d.state.toLowerCase().includes(q)) ||
        (d.zone && d.zone.toLowerCase().includes(q))
    );
  }, [DISTRICTS, searchQuery]);

  const handleSelectDistrict = (item) => {
    tapSuccess();
    setLocation(item);
    setModalVisible(false);
    setSearchQuery('');
  };

  const handleGps = async () => {
    tapMedium();
    await useGpsLocation();
    setModalVisible(false);
  };

  const getZoneBadgeColor = (zone) => {
    switch (zone) {
      case 'mountain':
        return '#06B6D4';
      case 'coastal':
        return '#3B82F6';
      case 'metro':
        return '#A855F7';
      case 'arid':
        return '#F59E0B';
      default:
        return '#10B981';
    }
  };

  return (
    <>
      <View style={styles.header}>
        {/* Brand */}
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <ShieldAlert size={18} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.brandText}>
              Weather<Text style={{ color: colors.accentCyan }}>GPT</Text>
            </Text>
            <Text style={styles.brandSub}>DISASTER INTELLIGENCE</Text>
          </View>
        </View>

        {/* Location Dropdown & GPS */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.locationPill, gpsActive && styles.locationPillGps]}
            onPress={() => {
              tapLight();
              setModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <MapPin size={13} color={gpsActive ? '#10B981' : colors.accentCyan} />
            <Text style={styles.locationText} numberOfLines={1}>
              {location.name}
            </Text>
            <ChevronDown size={13} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, gpsActive && styles.iconBtnActive]}
            onPress={handleGps}
            activeOpacity={0.7}
          >
            <Navigation size={15} color={gpsActive ? '#10B981' : colors.primaryLight} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              tapLight();
              refreshTelemetry();
            }}
            activeOpacity={0.7}
          >
            <RefreshCw size={15} color={isLoading ? colors.accentCyan : colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Nationwide Location Search & Selector Sheet */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Geospatial Telemetry Hub</Text>
                <Text style={styles.modalSub}>Select or search monitored region across India</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Live GPS Button */}
            <TouchableOpacity
              style={styles.gpsActionBtn}
              onPress={handleGps}
              activeOpacity={0.8}
            >
              <Navigation size={16} color="#FFFFFF" />
              <Text style={styles.gpsActionText}>Use Precise Live GPS Location</Text>
            </TouchableOpacity>

            {/* Search Input */}
            <View style={styles.searchBar}>
              <Search size={16} color={colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search city, state, or terrain (e.g. Delhi, Chamoli, Mumbai)..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={16} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* List */}
            <FlatList
              data={filteredDistricts}
              keyExtractor={(item) => item.name}
              contentContainerStyle={{ paddingBottom: 16 }}
              renderItem={({ item }) => {
                const isSelected = item.name === location.name;
                const zoneColor = getZoneBadgeColor(item.zone);

                return (
                  <TouchableOpacity
                    style={[styles.districtItem, isSelected && styles.districtItemSelected]}
                    onPress={() => handleSelectDistrict(item)}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.districtName, isSelected && { color: colors.accentCyan }]}>
                          {item.name}
                        </Text>
                        {item.zone && (
                          <View style={[styles.zoneBadge, { borderColor: zoneColor, backgroundColor: `${zoneColor}15` }]}>
                            <Text style={[styles.zoneText, { color: zoneColor }]}>
                              {item.zone.toUpperCase()}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.districtSub}>
                        {item.state ? `${item.state} • ` : ''}Elevation: {item.elevation || 'Nominal'}
                      </Text>
                    </View>

                    {isSelected && (
                      <CheckCircle2 size={18} color={colors.accentCyan} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 8,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 140,
  },
  locationPillGps: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  locationText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '75%',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  modalSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  gpsActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 11,
    borderRadius: 10,
  },
  gpsActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    padding: 0,
  },
  districtItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  districtItemSelected: {
    borderColor: colors.accentCyan,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  districtName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  districtSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  zoneBadge: {
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  zoneText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
