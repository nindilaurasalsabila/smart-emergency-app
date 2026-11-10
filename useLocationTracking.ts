import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { Coordinates } from './haversine';

export function useLocationTracking(distanceIntervalMeters: number = 10) {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let subscriber: Location.LocationSubscription | null = null;

    async function startTracking() {
      try {
        // Minta Izin Lokasi ke HP
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErrorMsg('Izin akses lokasi ditolak oleh pengguna.');
          setIsLoading(false);
          return;
        }

        // Ambil Lokasi Saat Ini
        const initialLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setLocation({
          latitude: initialLocation.coords.latitude,
          longitude: initialLocation.coords.longitude,
        });
        setIsLoading(false);

        // Update jika posisi bergerak sejauh X meter
        subscriber = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: distanceIntervalMeters,
          },
          (newLocation) => {
            setLocation({
              latitude: newLocation.coords.latitude,
              longitude: newLocation.coords.longitude,
            });
          }
        );
      } catch (err) {
        setErrorMsg('Gagal memuat sensor lokasi.');
        setIsLoading(false);
      }
    }

    startTracking();

    // Hentikan pelacak saat halaman ditutup
    return () => {
      if (subscriber) {
        subscriber.remove();
      }
    };
  }, [distanceIntervalMeters]);

  return { location, errorMsg, isLoading };
}