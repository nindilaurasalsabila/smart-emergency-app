import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

interface OfflineBannerProps {
  isOffline: boolean;
  isFromCache: boolean;
}

/**
 * Pertemuan 11 & 12: Banner Graceful Offline Fallback dengan animasi Reanimated.
 */
export const OfflineBanner = React.memo(
  ({ isOffline, isFromCache }: OfflineBannerProps) => {
    if (!isOffline && !isFromCache) return null;

    return (
      <Animated.View
        entering={FadeInUp.duration(240)}
        exiting={FadeOutUp.duration(180)}
        style={styles.banner}
      >
        <Text style={styles.text}>
          {isOffline
            ? 'Mode Offline: Menampilkan RS & Rekam Medis tersimpan lokal (Offline-First).'
            : 'Menampilkan data RS dari cache lokal sementara.'}
        </Text>
      </Animated.View>
    );
  }
);

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#B45309',
    marginHorizontal: 12,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
