import React, { memo, useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

/**
 * 60fps Reanimated shimmer-pulse skeleton placeholder.
 */
export const SkeletonBox = memo(function SkeletonBox({
  width = '100%',
  height,
  borderRadius = 8,
  style,
}: SkeletonBoxProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.95, {
        duration: 850,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );

    return () => {
      cancelAnimation(opacity);
    };
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        { width, height, borderRadius },
        animatedStyle,
        style,
      ]}
    />
  );
});

export const HospitalListSkeleton = memo(function HospitalListSkeleton({
  count = 4,
}: {
  count?: number;
}) {
  return (
    <View style={styles.listContainer}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={`skeleton-row-${index}`} style={styles.row}>
          <SkeletonBox width={30} height={30} borderRadius={15} />
          <View style={styles.rowBody}>
            <SkeletonBox width="65%" height={14} borderRadius={6} />
            <SkeletonBox
              width="35%"
              height={11}
              borderRadius={5}
              style={styles.mt6}
            />
            <SkeletonBox
              width="90%"
              height={11}
              borderRadius={5}
              style={styles.mt6}
            />
          </View>
          <SkeletonBox width={54} height={14} borderRadius={6} />
        </View>
      ))}
    </View>
  );
});

export const MapSkeleton = memo(function MapSkeleton({
  height = 300,
}: {
  height?: number;
}) {
  return (
    <View style={styles.mapContainer}>
      <SkeletonBox width="100%" height={height} borderRadius={10} />
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#E3E9EE',
  },
  listContainer: {
    paddingTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F2',
    gap: 12,
  },
  rowBody: {
    flex: 1,
  },
  mt6: {
    marginTop: 6,
  },
  mapContainer: {
    width: '100%',
  },
});
