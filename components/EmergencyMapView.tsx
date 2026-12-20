import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
} from 'react-native';

import MapView, { Marker, Region } from 'react-native-maps';
import * as Location from 'expo-location';

import {
  calculateHaversineDistance,
  formatDistance,
} from '../haversine';

import type { Hospital } from '../data/hospitals';

interface LocatedHospital extends Hospital {
  latitude: number;
  longitude: number;
}

interface HospitalWithDistance extends LocatedHospital {
  distance: number;
}

interface EmergencyMapViewProps {
  location: Location.LocationObject | null;
  hospitals: Hospital[];
  loading?: boolean;
}

export default function EmergencyMapView({
  location,
  hospitals,
  loading = false,
}: EmergencyMapViewProps) {
  const mapRef = useRef<MapView | null>(null);
  const hasFittedMap = useRef(false);

  const [locatedHospitals, setLocatedHospitals] = useState<
    LocatedHospital[]
  >([]);

  const [failedHospitals, setFailedHospitals] = useState<
    Hospital[]
  >([]);

  const [isGeocoding, setIsGeocoding] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);

  // Mengubah alamat rumah sakit menjadi koordinat.
  useEffect(() => {
    let cancelled = false;

    async function findHospitalCoordinates() {
      setIsGeocoding(true);
      setLocatedHospitals([]);
      setFailedHospitals([]);
      setProcessedCount(0);
      hasFittedMap.current = false;

      const successfulResults: LocatedHospital[] = [];
      const failures: Hospital[] = [];

      for (let index = 0; index < hospitals.length; index += 1) {
        if (cancelled) return;

        const hospital = hospitals[index];

        try {
          const results = await Location.geocodeAsync(
            hospital.address
          );

          const result = results[0];

          if (
            result &&
            Number.isFinite(result.latitude) &&
            Number.isFinite(result.longitude) &&
            result.latitude >= -90 &&
            result.latitude <= 90 &&
            result.longitude >= -180 &&
            result.longitude <= 180
          ) {
            successfulResults.push({
              ...hospital,
              latitude: result.latitude,
              longitude: result.longitude,
            });
          } else {
            failures.push(hospital);
          }
        } catch (error) {
          console.warn(
            `Gagal mencari koordinat ${hospital.name}:`,
            error
          );

          failures.push(hospital);
        }

        if (cancelled) return;

        setProcessedCount(index + 1);
        setLocatedHospitals([...successfulResults]);
        setFailedHospitals([...failures]);

        // Jeda antarpermintaan geocoding.
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 120);
        });
      }

      if (!cancelled) {
        setIsGeocoding(false);
      }
    }

    findHospitalCoordinates();

    return () => {
      cancelled = true;
    };
  }, [hospitals]);

  // Menghitung jarak lurus menggunakan Haversine.
  const sortedHospitals = useMemo<HospitalWithDistance[]>(() => {
    if (!location) return [];

    return locatedHospitals
      .map((hospital) => {
        const distance = calculateHaversineDistance(
          {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          },
          {
            latitude: hospital.latitude,
            longitude: hospital.longitude,
          }
        );

        return {
          ...hospital,
          distance,
        };
      })
      .sort((a, b) => a.distance - b.distance);
  }, [locatedHospitals, location]);

  // Mengatur tampilan peta agar lokasi pengguna dan
  // seluruh rumah sakit yang berhasil ditemukan terlihat.
  useEffect(() => {
    if (
      !location ||
      isGeocoding ||
      hasFittedMap.current ||
      !mapRef.current
    ) {
      return;
    }

    const coordinates = [
      {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      },
      ...locatedHospitals.map((hospital) => ({
        latitude: hospital.latitude,
        longitude: hospital.longitude,
      })),
    ];

    if (coordinates.length > 1) {
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: {
          top: 55,
          right: 45,
          bottom: 55,
          left: 45,
        },
        animated: true,
      });
    }

    hasFittedMap.current = true;
  }, [location, locatedHospitals, isGeocoding]);

  // Tampilan ketika aplikasi masih memuat.
  if (loading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="large" color="#244C68" />
        <Text style={styles.message}>
          Memuat lokasi...
        </Text>
      </View>
    );
  }

  // Tampilan ketika izin atau lokasi GPS belum tersedia.
  if (!location) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>
          Lokasi belum tersedia
        </Text>

        <Text style={styles.message}>
          Aktifkan GPS terlebih dahulu untuk melihat lokasi
          rumah sakit dan menghitung jaraknya.
        </Text>
      </View>
    );
  }

  const initialRegion: Region = {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    latitudeDelta: 0.5,
    longitudeDelta: 0.5,
  };

  return (
    <View style={styles.container}>
      {/* PETA INTERAKTIF */}
      <View style={styles.mapWrapper}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={initialRegion}
          showsUserLocation
          showsMyLocationButton
        >
          {/* Marker lokasi pengguna */}
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            title="Lokasi saya"
            description="Posisi perangkat saat ini"
            pinColor="#2878B8"
          />

          {/* Marker rumah sakit */}
          {locatedHospitals.map((hospital) => (
            <Marker
              key={hospital.id}
              coordinate={{
                latitude: hospital.latitude,
                longitude: hospital.longitude,
              }}
              title={hospital.name}
              description={`${hospital.address} • ${hospital.city}`}
              pinColor="#D93636"
            />
          ))}
        </MapView>
      </View>

      {/* STATUS PEMETAAN */}
      <View style={styles.progressContainer}>
        {isGeocoding ? (
          <View style={styles.progressRow}>
            <ActivityIndicator
              size="small"
              color="#244C68"
            />

            <Text style={styles.progressText}>
              Mencari koordinat: {processedCount}/
              {hospitals.length}
            </Text>
          </View>
        ) : (
          <Text style={styles.progressText}>
            Pemetaan selesai: {locatedHospitals.length} dari{' '}
            {hospitals.length} alamat ditemukan.
          </Text>
        )}

        {!isGeocoding && failedHospitals.length > 0 ? (
          <View style={styles.failedContainer}>
            <Text style={styles.warningTitle}>
              {failedHospitals.length} alamat belum berhasil
              ditemukan:
            </Text>

            {failedHospitals.map((hospital) => (
              <Text
                key={hospital.id}
                style={styles.warningText}
              >
                • {hospital.name} ({hospital.city})
              </Text>
            ))}

            <Text style={styles.warningNote}>
              Alamat tersebut perlu diperiksa kembali.
              Jangan menganggap lokasinya sudah terverifikasi.
            </Text>
          </View>
        ) : null}
      </View>

      {/* DAFTAR RUMAH SAKIT */}
      <View style={styles.listContainer}>
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            Daftar rumah sakit
          </Text>

          <Text style={styles.totalText}>
            {locatedHospitals.length} lokasi
          </Text>
        </View>

        {isGeocoding && locatedHospitals.length === 0 ? (
          <View style={styles.loadingList}>
            <ActivityIndicator color="#244C68" />

            <Text style={styles.message}>
              Sedang mencari koordinat rumah sakit...
            </Text>
          </View>
        ) : sortedHospitals.length === 0 ? (
          <Text style={styles.message}>
            Belum ada koordinat rumah sakit yang berhasil
            ditemukan.
          </Text>
        ) : (
          <FlatList
            data={sortedHospitals}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item, index }) => (
              <View style={styles.hospitalRow}>
                <View style={styles.numberContainer}>
                  <Text style={styles.numberText}>
                    {index + 1}
                  </Text>
                </View>

                <View style={styles.hospitalInfo}>
                  <Text style={styles.hospitalName}>
                    {item.name}
                  </Text>

                  <Text style={styles.cityText}>
                    {item.city}
                  </Text>

                  <Text style={styles.address}>
                    {item.address}
                  </Text>

                  {index === 0 ? (
                    <Text style={styles.nearestLabel}>
                      TERDEKAT BERDASARKAN JARAK GARIS LURUS
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.distance}>
                  {formatDistance(item.distance)}
                </Text>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  mapWrapper: {
    height: 320,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#EDF1F3',
  },

  map: {
    width: '100%',
    height: '100%',
  },

  emptyContainer: {
    height: 250,
    backgroundColor: '#F7F9FA',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  emptyTitle: {
    color: '#263640',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 7,
  },

  message: {
    color: '#87939B',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },

  progressContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F2',
  },

  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  progressText: {
    color: '#52636E',
    fontSize: 12,
  },

  failedContainer: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#FFF8F1',
    borderRadius: 8,
  },

  warningTitle: {
    color: '#A85C18',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },

  warningText: {
    color: '#A85C18',
    fontSize: 11,
    marginTop: 4,
    lineHeight: 17,
  },

  warningNote: {
    color: '#876B50',
    fontSize: 10,
    marginTop: 8,
    lineHeight: 15,
  },

  listContainer: {
    paddingTop: 19,
  },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },

  listTitle: {
    color: '#263640',
    fontSize: 15,
    fontWeight: '700',
  },

  totalText: {
    color: '#87939B',
    fontSize: 11,
  },

  loadingList: {
    paddingVertical: 25,
    alignItems: 'center',
  },

  hospitalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F2',
  },

  numberContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EDF3F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  numberText: {
    color: '#244C68',
    fontSize: 12,
    fontWeight: '700',
  },

  hospitalInfo: {
    flex: 1,
    marginRight: 8,
  },

  hospitalName: {
    color: '#344B5B',
    fontSize: 13,
    fontWeight: '600',
  },

  cityText: {
    color: '#244C68',
    fontSize: 11,
    marginTop: 3,
    fontWeight: '600',
  },

  address: {
    color: '#929BA1',
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },

  nearestLabel: {
    color: '#269B69',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 5,
    letterSpacing: 0.3,
  },

  distance: {
    color: '#244C68',
    fontSize: 12,
    fontWeight: '700',
  },
});
