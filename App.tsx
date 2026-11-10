import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useLocationTracking } from './useLocationTracking';
import { calculateHaversineDistance, Coordinates } from './haversine';

const EMERGENCY_HOSPITAL: Coordinates & { name: string } = {
  name: 'RS Universitas Muhammadiyah Malang (RS UMM)',
  latitude: -7.9158,
  longitude: 112.5975,
};

export default function App() {
  const { location, errorMsg, isLoading } = useLocationTracking(10); 

  const distanceToHospital = useMemo(() => {
    if (!location) return null;
    return calculateHaversineDistance(location, EMERGENCY_HOSPITAL);
  }, [location]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#D32F2F" />
        <Text style={{ marginTop: 10 }}>Mendeteksi Lokasi GPS...</Text>
      </View>
    );
  }

  if (errorMsg || !location) {
    return (
      <View style={styles.center}>
        <Text style={{ color: 'red', textAlign: 'center' }}>{errorMsg || 'Lokasi tidak tersedia'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 1. Peta Interaktif */}
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation={true}
      >
        {/* Marker Posisi Korban / Pengguna */}
        <Marker
          coordinate={location}
          title="Posisi Anda (Korban)"
          description="Titik darurat aktif"
          pinColor="#D32F2F"
        />

        {/* Marker Rumah Sakit Terdekat */}
        <Marker
          coordinate={EMERGENCY_HOSPITAL}
          title={EMERGENCY_HOSPITAL.name}
          description={`Jarak: ${distanceToHospital} KM`}
          pinColor="#1976D2"
        />
      </MapView>

      {/* 2. Kartu Status Darurat */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚨 Tanggap Darurat Medis (SDG 3)</Text>
        <Text style={styles.infoText}>📍 Koordinat Anda: {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</Text>
        <Text style={styles.hospitalText}>🏥 Faskes Terdekat: {EMERGENCY_HOSPITAL.name}</Text>
        <Text style={styles.distanceHighlight}>
          📏 Jarak Garis Lurus (Haversine): {distanceToHospital} km
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#D32F2F', marginBottom: 8 },
  infoText: { fontSize: 13, color: '#555', marginBottom: 4 },
  hospitalText: { fontSize: 14, fontWeight: '600', color: '#222', marginTop: 4 },
  distanceHighlight: { fontSize: 15, fontWeight: 'bold', color: '#1976D2', marginTop: 6 },
});