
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

  const distanceInterval = DISTANCE_INTERVALS[mode];

  const stopTracking = useCallback(() => {
    if (subscription.current) {
      subscription.current.remove();
      subscription.current = null;
    }
    setIsTracking(false);
  }, []);

  const startTracking = useCallback(async () => {
    try {
      setError(null);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setError('Izin lokasi tidak diberikan.');
        return;
      }

      const currentLocation =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

      setLocation(currentLocation);

      if (subscription.current) {
        subscription.current.remove();
      }

      subscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval,
          timeInterval: 3000,
        },
        (newLocation) => setLocation(newLocation)
      );

      setIsTracking(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mendapatkan lokasi pengguna.'
      );
      setIsTracking(false);
    }
  }, [distanceInterval]);

  useEffect(() => {
    return () => {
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
