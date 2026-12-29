import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';

import MapView, { Marker, Region } from 'react-native-maps';
import * as Location from 'expo-location';

import {
  calculateHaversineDistance,
  formatDistance,
} from '../haversine';
import type { Hospital } from '../data/hospitals';
import useHospitalSearchPipeline, {
  CITY_FILTERS,
} from '../hooks/useHospitalSearchPipeline';
import {
  loadHospitalCoordinatesCache,
  saveHospitalCoordinatesCache,
} from '../services/localFileStorage';
import type { RealtimeResponderUnit } from '../services/realtimeEmergencyService';
import { HospitalListSkeleton, MapSkeleton } from './SkeletonLoader';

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
  responderUnits?: RealtimeResponderUnit[];
  isOffline?: boolean;
  loading?: boolean;
}

interface HospitalRowProps {
  item: HospitalWithDistance;
  index: number;
}

const HospitalRow = memo(function HospitalRow({
  item,
  index,
}: HospitalRowProps) {
  return (
    <View style={styles.hospitalRow}>
      <View style={styles.numberContainer}>
        <Text style={styles.numberText}>{index + 1}</Text>
      </View>

      <View style={styles.hospitalInfo}>
        <Text style={styles.hospitalName}>{item.name}</Text>
        <Text style={styles.cityText}>{item.city}</Text>
        <Text style={styles.address}>{item.address}</Text>

        {index === 0 ? (
          <Text style={styles.nearestLabel}>
            TERDEKAT BERDASARKAN JARAK GARIS LURUS
          </Text>
        ) : null}
      </View>

      <Text style={styles.distance}>{formatDistance(item.distance)}</Text>
    </View>
  );
});

function EmergencyMapView({
  location,
  hospitals,
  responderUnits = [],
  isOffline = false,
  loading = false,
}: EmergencyMapViewProps) {
  const { width, height } = useWindowDimensions();
  const isWideLayout = width > height || width >= 768;
  const mapHeight = isWideLayout ? 360 : 300;

  const mapRef = useRef<MapView | null>(null);
  const hasFittedMap = useRef(false);

  const [locatedHospitals, setLocatedHospitals] = useState<
    LocatedHospital[]
  >([]);
  const [failedHospitals, setFailedHospitals] = useState<Hospital[]>([]);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [usedOfflineCache, setUsedOfflineCache] = useState(false);

  // RxJS search & city filter pipeline (debounceTime + distinctUntilChanged + switchMap)
  const {
    searchQuery,
    setSearchQuery,
    cityFilter,
    setCityFilter,
    resetFilters,
    filteredHospitals,
    isSearching,
  } = useHospitalSearchPipeline(hospitals);

  // Geocode hospital addresses with Scoped Storage cache & graceful offline fallback
  useEffect(() => {
    let cancelled = false;
    let delayTimer: ReturnType<typeof setTimeout> | null = null;

    async function findHospitalCoordinates() {
      setIsGeocoding(true);
      setUsedOfflineCache(false);
      hasFittedMap.current = false;

      const cachedItems = await loadHospitalCoordinatesCache();
      if (cancelled) return;

      const cacheMap = new Map(
        cachedItems.map((item) => [item.id, item])
      );

      if (isOffline) {
        const offlineResults: LocatedHospital[] = [];
        hospitals.forEach((hospital) => {
          const cached = cacheMap.get(hospital.id);
          if (cached) {
            offlineResults.push({
              ...hospital,
              latitude: cached.latitude,
              longitude: cached.longitude,
            });
          }
        });

        if (!cancelled) {
          setLocatedHospitals(offlineResults);
          setFailedHospitals([]);
          setProcessedCount(hospitals.length);
          setUsedOfflineCache(true);
          setIsGeocoding(false);
        }
        return;
      }

      const successfulResults: LocatedHospital[] = [];
      const uncachedHospitals: Hospital[] = [];

      hospitals.forEach((hospital) => {
        const cached = cacheMap.get(hospital.id);
        if (cached) {
          successfulResults.push({
            ...hospital,
            latitude: cached.latitude,
            longitude: cached.longitude,
          });
        } else {
          uncachedHospitals.push(hospital);
        }
      });

      setLocatedHospitals([...successfulResults]);
      setFailedHospitals([]);
      setProcessedCount(successfulResults.length);

      if (uncachedHospitals.length === 0) {
        setIsGeocoding(false);
        return;
      }

      const failures: Hospital[] = [];

      for (let index = 0; index < uncachedHospitals.length; index += 1) {
        if (cancelled) return;

        const hospital = uncachedHospitals[index];

        try {
          const results = await Location.geocodeAsync(hospital.address);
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

        setProcessedCount(
          hospitals.length - uncachedHospitals.length + index + 1
        );
        setLocatedHospitals([...successfulResults]);
        setFailedHospitals([...failures]);

        await new Promise<void>((resolve) => {
          delayTimer = setTimeout(resolve, 120);
        });
      }

      if (!cancelled) {
        try {
          await saveHospitalCoordinatesCache(
            successfulResults.map((item) => ({
              id: item.id,
              latitude: item.latitude,
              longitude: item.longitude,
            }))
          );
        } catch (err) {
          console.warn('Gagal menyimpan cache koordinat rumah sakit:', err);
        }
        setIsGeocoding(false);
      }
    }

    void findHospitalCoordinates();

    return () => {
      cancelled = true;
      if (delayTimer) {
        clearTimeout(delayTimer);
      }
    };
  }, [hospitals, isOffline]);

  const filteredIds = useMemo(
    () => new Set(filteredHospitals.map((h) => h.id)),
    [filteredHospitals]
  );

  // Filter located hospitals by RxJS pipeline results and sort by Haversine distance
  const sortedHospitals = useMemo<HospitalWithDistance[]>(() => {
    const visibleLocated = locatedHospitals.filter((h) =>
      filteredIds.has(h.id)
    );

    if (!location) return [];

    return visibleLocated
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
  }, [locatedHospitals, filteredIds, location]);

  // Fit map bounds once geocoding completes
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

  const renderHospitalItem = useCallback(
    ({ item, index }: { item: HospitalWithDistance; index: number }) => (
      <HospitalRow item={item} index={index} />
    ),
    []
  );

  const initialRegion = useMemo<Region | null>(() => {
    if (!location) return null;
    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      latitudeDelta: 0.25,
      longitudeDelta: 0.25,
    };
  }, [location]);

  if (loading) {
    return (
      <View style={styles.container}>
        <MapSkeleton height={mapHeight} />
        <HospitalListSkeleton count={4} />
      </View>
    );
  }

  if (!location || !initialRegion) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Lokasi belum tersedia</Text>
        <Text style={styles.message}>
          Aktifkan GPS terlebih dahulu untuk melihat lokasi rumah sakit,
          ambulans real-time, dan menghitung jaraknya.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* FILTER & PENCARIAN REAKTIF (RxJS) */}
      <View style={styles.searchSection}>
        <View style={styles.searchInputRow}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari rumah sakit atau alamat (RxJS)..."
            placeholderTextColor="#8D99A2"
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {searchQuery || cityFilter !== 'Semua' ? (
            <TouchableOpacity
              style={styles.resetButton}
              onPress={resetFilters}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.chipRow}>
          {CITY_FILTERS.map((city) => {
            const active = cityFilter === city;
            return (
              <TouchableOpacity
                key={city}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCityFilter(city)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.chipText,
                    active && styles.chipTextActive,
                  ]}
                >
                  {city}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* RESPONSIVE SPLIT FOR WIDE/LANDSCAPE SCREENS */}
      <View style={isWideLayout ? styles.wideRow : undefined}>
        <View style={isWideLayout ? styles.wideMapPane : undefined}>
          {/* PETA INTERAKTIF */}
          <View style={[styles.mapWrapper, { height: mapHeight }]}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={initialRegion}
              showsUserLocation
              showsMyLocationButton
            >
              <Marker
                coordinate={{
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                }}
                title="Lokasi saya"
                description="Posisi perangkat saat ini"
                pinColor="#2878B8"
              />

              {/* Marker unit ambulans & relawan real-time */}
              {responderUnits.map((unit) => (
                <Marker
                  key={unit.id}
                  coordinate={{
                    latitude: unit.latitude,
                    longitude: unit.longitude,
                  }}
                  title={unit.callSign}
                  description={`${unit.status} • ETA ${unit.etaMinutes} mnt`}
                  pinColor={
                    unit.type === 'ambulance' ? '#269B69' : '#E67E22'
                  }
                />
              ))}

              {/* Marker rumah sakit */}
              {sortedHospitals.map((hospital) => (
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

          {/* STATUS PEMETAAN & OFFLINE FALLBACK */}
          <View style={styles.progressContainer}>
            {isGeocoding ? (
              <Text style={styles.progressText}>
                Memetakan koordinat: {processedCount}/{hospitals.length}
              </Text>
            ) : usedOfflineCache ? (
              <Text style={styles.offlineCacheText}>
                Mode Offline: menampilkan {locatedHospitals.length} lokasi
                dari cache lokal.
              </Text>
            ) : (
              <Text style={styles.progressText}>
                Pemetaan selesai: {locatedHospitals.length} dari{' '}
                {hospitals.length} alamat ditemukan.
              </Text>
            )}

            {!isGeocoding && failedHospitals.length > 0 ? (
              <View style={styles.failedContainer}>
                <Text style={styles.warningTitle}>
                  {failedHospitals.length} alamat belum ditemukan:
                </Text>
                {failedHospitals.slice(0, 3).map((hospital) => (
                  <Text key={hospital.id} style={styles.warningText}>
                    • {hospital.name} ({hospital.city})
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        {/* DAFTAR RUMAH SAKIT */}
        <View
          style={[
            styles.listContainer,
            isWideLayout && styles.wideListPane,
          ]}
        >
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Daftar rumah sakit</Text>
            <Text style={styles.totalText}>
              {sortedHospitals.length} tampil
            </Text>
          </View>

          {isSearching ||
          (isGeocoding && locatedHospitals.length === 0) ? (
            <HospitalListSkeleton count={4} />
          ) : sortedHospitals.length === 0 ? (
            <Text style={styles.message}>
              Tidak ada rumah sakit yang sesuai dengan filter saat ini.
            </Text>
          ) : (
            <FlatList
              data={sortedHospitals}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={renderHospitalItem}
            />
          )}
        </View>
      </View>
    </View>
  );
}

export default memo(EmergencyMapView);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchSection: {
    marginBottom: 14,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#F4F7F9',
    borderWidth: 1,
    borderColor: '#DCE3E8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#202B33',
  },
  resetButton: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  resetButtonText: {
    color: '#C03939',
    fontSize: 12,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    backgroundColor: '#EEF2F5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  chipActive: {
    backgroundColor: '#244C68',
  },
  chipText: {
    color: '#485963',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  wideRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  wideMapPane: {
    flex: 1,
  },
  wideListPane: {
    flex: 1,
    paddingTop: 0,
  },
  mapWrapper: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#EDF1F3',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  emptyContainer: {
    height: 220,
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
  progressText: {
    color: '#52636E',
    fontSize: 12,
  },
  offlineCacheText: {
    color: '#A85C18',
    fontSize: 12,
    fontWeight: '600',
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
  listContainer: {
    paddingTop: 16,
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
