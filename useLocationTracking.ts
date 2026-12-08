import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Location from 'expo-location';
import { Coordinates } from './haversine';

export interface LocationTrackingResult {
  location: Coordinates | null;
  errorMsg: string | null;
  isLoading: boolean;
  retryTracking: () => void;
}

/**
 * Architect's Audit Protocol:
 * - Check 1: Explicit Error Handling & Just-In-Time Permissions (GPS service + foreground permission)
 * - Check 3: Unsubscribe & Cleanup (watcher + AppState listener + isMounted guard)
 */
export function useLocationTracking(
  distanceIntervalMeters: number = 10
): LocationTrackingResult {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [retryToken, setRetryToken] = useState<number>(0);

  const subscriberRef = useRef<Location.LocationSubscription | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const stopWatcher = useCallback(() => {
    if (subscriberRef.current) {
      subscriberRef.current.remove();
      subscriberRef.current = null;
    }
  }, []);

  const retryTracking = useCallback(() => {
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    async function startTracking() {
      stopWatcher();
      if (isMountedRef.current) {
        setIsLoading(true);
        setErrorMsg(null);
      }

      try {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
          if (isMountedRef.current) {
            setErrorMsg(
              'Layanan GPS perangkat nonaktif. Aktifkan GPS lalu tekan Coba Lagi.'
            );
            setIsLoading(false);
          }
          return;
        }

        let { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
        if (status !== Location.PermissionStatus.GRANTED) {
          const response = await Location.requestForegroundPermissionsAsync();
          status = response.status;
          canAskAgain = response.canAskAgain;
        }

        if (status !== Location.PermissionStatus.GRANTED) {
          if (isMountedRef.current) {
            setErrorMsg(
              canAskAgain
                ? 'Izin akses lokasi ditolak oleh pengguna.'
                : 'Izin lokasi ditolak permanen. Aktifkan izin lokasi di Pengaturan.'
            );
            setIsLoading(false);
          }
          return;
        }

        const initialLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        if (!isMountedRef.current) return;

        setLocation({
          latitude: initialLocation.coords.latitude,
          longitude: initialLocation.coords.longitude,
        });
        setIsLoading(false);

        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: distanceIntervalMeters,
          },
          (newLocation) => {
            if (!isMountedRef.current) return;
            setLocation({
              latitude: newLocation.coords.latitude,
              longitude: newLocation.coords.longitude,
            });
          }
        );

        if (!isMountedRef.current) {
          subscription.remove();
          return;
        }

        subscriberRef.current = subscription;
      } catch (err) {
        console.error('useLocationTracking error:', err);
        if (isMountedRef.current) {
          setErrorMsg('Gagal memuat sensor lokasi GPS.');
          setIsLoading(false);
        }
      }
    }

    startTracking();

    // Jeda watcher saat aplikasi di background untuk mencegah kebocoran baterai & memori
    const appStateSub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          if (!subscriberRef.current && isMountedRef.current) {
            startTracking();
          }
        } else {
          stopWatcher();
        }
      }
    );

    return () => {
      isMountedRef.current = false;
      stopWatcher();
      appStateSub.remove();
    };
  }, [distanceIntervalMeters, retryToken, stopWatcher]);

  return { location, errorMsg, isLoading, retryTracking };
}
