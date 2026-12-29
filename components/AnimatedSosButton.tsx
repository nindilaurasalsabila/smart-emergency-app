import React, { memo, useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedSosButtonProps {
  status: 'idle' | 'dispatched' | 'queued-offline';
  onPress: () => void;
}

/**
 * High-performance Reanimated SOS Panic Button with pulse ring and spring press feedback.
 */
function AnimatedSosButton({
  status,
  onPress,
}: AnimatedSosButtonProps) {
  const scale = useSharedValue(1);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.45);

  const isActive = status !== 'idle';

  useEffect(() => {
    pulseScale.value = withRepeat(
      withTiming(isActive ? 1.32 : 1.18, {
        duration: isActive ? 900 : 1600,
        easing: Easing.out(Easing.ease),
      }),
      -1,
      false
    );

    pulseOpacity.value = withRepeat(
      withTiming(0, {
        duration: isActive ? 900 : 1600,
        easing: Easing.out(Easing.ease),
      }),
      -1,
      false
    );

    return () => {
      cancelAnimation(pulseScale);
      cancelAnimation(pulseOpacity);
      cancelAnimation(scale);
    };
  }, [isActive, pulseOpacity, pulseScale, scale]);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const handlePressIn = useCallback(() => {
    scale.set(withSpring(0.93, { damping: 14, stiffness: 220 }));
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.set(withSpring(1, { damping: 12, stiffness: 180 }));
  }, [scale]);

  const bgColor =
    status === 'dispatched'
      ? '#1E824C'
      : status === 'queued-offline'
      ? '#C67A18'
      : '#D93636';

  const ringColor =
    status === 'dispatched'
      ? '#A6E6C3'
      : status === 'queued-offline'
      ? '#F7D8A8'
      : '#F8DCDC';

  const subtitleText =
    status === 'dispatched'
      ? 'SINYAL TERKIRIM • BATALKAN'
      : status === 'queued-offline'
      ? 'ANTREAN OFFLINE • KETUK'
      : 'TEKAN UNTUK DARURAT';

  return (
    <View style={styles.wrapper}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRing,
          { borderColor: bgColor },
          pulseAnimatedStyle,
        ]}
      />
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel="Tombol Darurat SOS"
      >
        <Animated.View
          style={[
            styles.sosButton,
            { backgroundColor: bgColor, borderColor: ringColor },
            buttonAnimatedStyle,
          ]}
        >
          <Text style={styles.sosTitle}>SOS</Text>
          <Text style={styles.sosSubtitle}>{subtitleText}</Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default memo(AnimatedSosButton);

const styles = StyleSheet.create({
  wrapper: {
    width: 170,
    height: 170,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 142,
    height: 142,
    borderRadius: 71,
    borderWidth: 3,
  },
  sosButton: {
    width: 142,
    height: 142,
    borderRadius: 71,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 6,
    elevation: 4,
  },
  sosTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 2,
  },
  sosSubtitle: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
