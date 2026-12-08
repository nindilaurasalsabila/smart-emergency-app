import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface MapSkeletonLoaderProps {
  isLandscape: boolean;
}

/**
 * Pertemuan 12 & 13: Skeleton UI berjalan pada native UI thread (60 FPS).
 */
export const MapSkeletonLoader = React.memo(({ isLandscape }: MapSkeletonLoaderProps) => {
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(0.85, {
        duration: 800,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );

    return () => {
      cancelAnimation(pulse);
    };
  }, [pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <View
      style={[
        styles.container,
        isLandscape ? styles.rowLayout : styles.columnLayout,
      ]}
      accessibilityLabel="Memuat peta darurat"
    >
      <Animated.View
        style={[
          styles.mapBlock,
          isLandscape ? styles.mapLandscape : styles.mapPortrait,
          animatedStyle,
        ]}
      >
        <View style={styles.pillPlaceholder} />
      </Animated.View>

      <View
        style={[
          styles.panel,
          isLandscape ? styles.panelLandscape : styles.panelPortrait,
        ]}
      >
        <Animated.View style={[styles.searchPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.cardPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.cardPlaceholderShort, animatedStyle]} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  columnLayout: {
    flexDirection: 'column',
  },
  rowLayout: {
    flexDirection: 'row',
  },
  mapBlock: {
    backgroundColor: '#E2E8F0',
    justifyContent: 'flex-end',
    padding: 16,
  },
  mapPortrait: {
    flex: 1.15,
  },
  mapLandscape: {
    flex: 1.25,
  },
  pillPlaceholder: {
    width: 150,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CBD5E1',
  },
  panel: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 12,
  },
  panelPortrait: {
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  panelLandscape: {
    flex: 1,
    borderLeftWidth: 1,
    borderLeftColor: '#E2E8F0',
  },
  searchPlaceholder: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  cardPlaceholder: {
    height: 82,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  cardPlaceholderShort: {
    height: 82,
    width: '88%',
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
});
