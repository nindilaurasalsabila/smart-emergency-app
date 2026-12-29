
import { useState, useRef, useCallback, useEffect } from 'react';
import * as Location from 'expo-location';

export type TrackingMode = 'normal' | 'emergency' | 'battery-saving';

const DISTANCE_INTERVALS: Record<TrackingMode, number> = {
  normal: 25,
  emergency: 5,
  'battery-saving': 100,
};

export default function useLocationTracking(
  mode: TrackingMode = 'normal'
) {
  const [location, setLocation] =
    useState<Location.LocationObject | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState(false);

  const subscription =
    useRef<Location.LocationSubscription | null>(null);
  const isMountedRef = useRef(true);
  const trackingRequestIdRef = useRef(0);

  const distanceInterval = DISTANCE_INTERVALS[mode];

  const stopTracking = useCallback(() => {
    trackingRequestIdRef.current += 1;
    if (subscription.current) {
      subscription.current.remove();
      subscription.current = null;
    }
    setIsTracking(false);
  }, []);

  const startTracking = useCallback(async () => {
    const requestId = ++trackingRequestIdRef.current;

    try {
      setError(null);

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!isMountedRef.current || requestId !== trackingRequestIdRef.current) {
        return;
      }
      if (!servicesEnabled) {
        setError('Layanan GPS perangkat sedang nonaktif.');
        setIsTracking(false);
        return;
      }

      const permission =
        await Location.requestForegroundPermissionsAsync();
      if (!isMountedRef.current || requestId !== trackingRequestIdRef.current) {
        return;
      }

      if (permission.status !== 'granted') {
        setError(
          permission.canAskAgain === false
            ? 'Izin lokasi ditolak permanen. Aktifkan melalui pengaturan perangkat.'
            : 'Izin lokasi tidak diberikan.'
        );
        setIsTracking(false);
        return;
      }

      const currentLocation =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      if (!isMountedRef.current || requestId !== trackingRequestIdRef.current) {
        return;
      }

      setLocation(currentLocation);

      if (subscription.current) {
        subscription.current.remove();
        subscription.current = null;
      }

      const nextSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval,
          timeInterval: 3000,
        },
        (newLocation) => {
          if (isMountedRef.current) {
            setLocation(newLocation);
          }
        }
      );

      if (!isMountedRef.current || requestId !== trackingRequestIdRef.current) {
        nextSubscription.remove();
        return;
      }

      subscription.current = nextSubscription;
      setIsTracking(true);
    } catch (err) {
      if (!isMountedRef.current || requestId !== trackingRequestIdRef.current) {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mendapatkan lokasi pengguna.'
      );
      setIsTracking(false);
    }
  }, [distanceInterval]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      trackingRequestIdRef.current += 1;
      subscription.current?.remove();
      subscription.current = null;
    };
  }, []);

  return {
    location,
    error,
    isTracking,
    distanceInterval,
    startTracking,
    stopTracking,
  };
}
