import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { EmergencyFacility, IgdStatus } from '../emergencyHospitals';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const STATUS_COLORS: Record<IgdStatus, string> = {
  Tersedia: '#15803D',
  Sibuk: '#D97706',
  Penuh: '#B91C1C',
};

interface HospitalCardProps {
  facility: EmergencyFacility;
  liveStatus: IgdStatus;
  distanceKm: number | null;
  isSelected: boolean;
  onSelect: (facility: EmergencyFacility) => void;
}

/**
 * Pertemuan 12 & 13: Kartu RS memoized (16ms Mandate) dengan mikro-interaksi spring.
 */
export const HospitalCard = React.memo(
  ({
    facility,
    liveStatus,
    distanceKm,
    isSelected,
    onSelect,
  }: HospitalCardProps) => {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const handlePressIn = useCallback(() => {
      scale.value = withSpring(0.97, { damping: 16, stiffness: 320 });
    }, [scale]);

    const handlePressOut = useCallback(() => {
      scale.value = withSpring(1, { damping: 16, stiffness: 320 });
    }, [scale]);

    const handlePress = useCallback(() => {
      onSelect(facility);
    }, [facility, onSelect]);

    return (
      <AnimatedPressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          isSelected && styles.cardSelected,
          animatedStyle,
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            {facility.name}
          </Text>
          <View
            style={[
              styles.badge,
              { backgroundColor: STATUS_COLORS[liveStatus] },
            ]}
          >
            <Text style={styles.badgeText}>IGD: {liveStatus}</Text>
          </View>
        </View>

        <Text style={styles.address} numberOfLines={1}>
          {facility.address}
        </Text>

        <View style={styles.footerRow}>
          <Text style={styles.meta}>
            {facility.category} • {facility.phone}
          </Text>
          {distanceKm !== null && (
            <Text style={styles.distance}>{distanceKm} KM</Text>
          )}
        </View>
      </AnimatedPressable>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardSelected: {
    borderColor: '#D32F2F',
    backgroundColor: '#FEF2F2',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  address: {
    fontSize: 12,
    color: '#475569',
    marginBottom: 6,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meta: {
    fontSize: 11,
    color: '#64748B',
  },
  distance: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1976D2',
  },
});
