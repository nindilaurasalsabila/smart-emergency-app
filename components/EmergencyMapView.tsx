import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  ListRenderItem,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { calculateHaversineDistance, Coordinates } from '../haversine';
import {
  EmergencyFacility,
  IgdStatus,
  PRIMARY_EMERGENCY_HOSPITAL,
} from '../emergencyHospitals';
import {
  FacilityFilter,
  useHospitalSearchPipeline,
} from '../hooks/useHospitalSearchPipeline';
import {
  RealtimeConnectionState,
  useRealtimeIgdStream,
} from '../hooks/useRealtimeIgdStream';
import { HospitalCard } from './HospitalCard';
import { MapSkeletonLoader } from './MapSkeletonLoader';
import { OfflineBanner } from './OfflineBanner';

const FILTER_OPTIONS: FacilityFilter[] = ['Semua', 'RS', 'Klinik'];

const CONNECTION_LABELS: Record<RealtimeConnectionState, string> = {
  websocket: 'WebSocket Live',
  'realtime-stream': 'Real-Time Stream',
  'paused-background': 'Dijeda (Background)',
  'offline-fallback': 'Offline Cache',
};

interface EnrichedFacility {
  facility: EmergencyFacility;
  liveStatus: IgdStatus;
  distanceKm: number | null;
}

interface FacilityMarkerProps {
  facility: EmergencyFacility;
  liveStatus: IgdStatus;
  isPrimary: boolean;
  onPress: (facility: EmergencyFacility) => void;
}

/**
 * 16-Millisecond Mandate: Marker memoized agar tidak re-render saat state lain berubah.
 */
const FacilityMarker = React.memo(
  ({ facility, liveStatus, isPrimary, onPress }: FacilityMarkerProps) => {
    const handlePress = useCallback(() => {
      onPress(facility);
    }, [facility, onPress]);

    return (
      <Marker
        coordinate={{
          latitude: facility.latitude,
          longitude: facility.longitude,
        }}
        title={facility.name}
        description={`IGD: ${liveStatus} • ${facility.address}`}
        pinColor={isPrimary ? '#1976D2' : '#0F766E'}
        onPress={handlePress}
      />
    );
  }
);

interface EmergencyMapViewProps {
  location: Coordinates | null;
  errorMsg: string | null;
  isLocLoading: boolean;
  isOffline: boolean;
  isMedicalSaved: boolean;
  onRetryLocation: () => void;
}

export const EmergencyMapView = React.memo(
  ({
    location,
    errorMsg,
    isLocLoading,
    isOffline,
    isMedicalSaved,
    onRetryLocation,
  }: EmergencyMapViewProps) => {
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;

    const mapRef = useRef<MapView | null>(null);
    const [selectedFacility, setSelectedFacility] = useState<EmergencyFacility>(
      PRIMARY_EMERGENCY_HOSPITAL
    );

    // Pertemuan 11: RxJS Search/Filter Pipeline & Real-Time IGD Status Stream
    const {
      searchQuery,
      selectedFilter,
      results,
      isSearching,
      isFromCache,
      searchError,
      handleSearchChange,
      handleFilterChange,
    } = useHospitalSearchPipeline(isOffline);

    const {
      statusMap: liveStatusMap,
      connectionState,
      lastUpdatedAt,
      backgroundPauseCount,
    } = useRealtimeIgdStream(isOffline);

    // 16-Millisecond Mandate: Memoized initialRegion (fallback ke RS UMM jika GPS gagal)
    const initialRegion = useMemo<Region>(
      () => ({
        latitude: location?.latitude ?? PRIMARY_EMERGENCY_HOSPITAL.latitude,
        longitude: location?.longitude ?? PRIMARY_EMERGENCY_HOSPITAL.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      }),
      [location?.latitude, location?.longitude]
    );

    // 16-Millisecond Mandate: Hitung jarak Haversine & gabungkan status IGD real-time
    const enrichedFacilities = useMemo<EnrichedFacility[]>(() => {
      return results.map((facility) => ({
        facility,
        liveStatus: liveStatusMap[facility.id] ?? facility.igdStatus,
        distanceKm: location
          ? calculateHaversineDistance(location, facility)
          : null,
      }));
    }, [results, liveStatusMap, location]);

    const selectedDistance = useMemo(() => {
      if (!location) return null;
      return calculateHaversineDistance(location, selectedFacility);
    }, [location, selectedFacility]);

    const handleSelectFacility = useCallback((facility: EmergencyFacility) => {
      setSelectedFacility(facility);
      mapRef.current?.animateToRegion(
        {
          latitude: facility.latitude,
          longitude: facility.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        },
        550
      );
    }, []);

    const handleCenterOnUser = useCallback(() => {
      const target = location ?? PRIMARY_EMERGENCY_HOSPITAL;
      mapRef.current?.animateToRegion(
        {
          latitude: target.latitude,
          longitude: target.longitude,
          latitudeDelta: 0.018,
          longitudeDelta: 0.018,
        },
        550
      );
    }, [location]);

    const keyExtractor = useCallback(
      (item: EnrichedFacility) => item.facility.id,
      []
    );

    const renderFacilityItem = useCallback<ListRenderItem<EnrichedFacility>>(
      ({ item }) => (
        <HospitalCard
          facility={item.facility}
          liveStatus={item.liveStatus}
          distanceKm={item.distanceKm}
          isSelected={selectedFacility.id === item.facility.id}
          onSelect={handleSelectFacility}
        />
      ),
      [selectedFacility.id, handleSelectFacility]
    );

    // Pertemuan 12 & Audit Check 2: Skeleton UI saat menunggu lock GPS awal
    if (isLocLoading && !errorMsg) {
      return <MapSkeletonLoader isLandscape={isLandscape} />;
    }

    return (
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <OfflineBanner isOffline={isOffline} isFromCache={isFromCache} />

        {/* Architect's Audit Protocol Check 1: Explicit Error Handling + Retry */}
        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
            <Pressable style={styles.retryBtn} onPress={onRetryLocation}>
              <Text style={styles.retryBtnText}>Coba Lagi</Text>
            </Pressable>
          </View>
        ) : null}

        <View
          style={[
            styles.contentWrapper,
            isLandscape ? styles.rowLayout : styles.columnLayout,
          ]}
        >
          {/* Panel Peta Darurat */}
          <View
            style={
              isLandscape ? styles.mapPaneLandscape : styles.mapPanePortrait
            }
          >
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={initialRegion}
              showsUserLocation={Boolean(location)}
              showsMyLocationButton={true}
            >
              {location ? (
                <Marker
                  coordinate={location}
                  title="Posisi Korban (Real-Time)"
                  pinColor="#D32F2F"
                />
              ) : null}

              {enrichedFacilities.map(({ facility, liveStatus }) => (
                <FacilityMarker
                  key={facility.id}
                  facility={facility}
                  liveStatus={liveStatus}
                  isPrimary={facility.id === PRIMARY_EMERGENCY_HOSPITAL.id}
                  onPress={handleSelectFacility}
                />
              ))}
            </MapView>

            {/* Ringkasan RS Terpilih + Tombol Pusatkan */}
            <View style={styles.floatingCard}>
              <View style={styles.floatingHeader}>
                <Text style={styles.floatingTitle} numberOfLines={1}>
                  🚨 {selectedFacility.name}
                </Text>
                <Pressable
                  style={styles.centerBtn}
                  onPress={handleCenterOnUser}
                >
                  <Text style={styles.centerBtnText}>Pusatkan</Text>
                </Pressable>
              </View>
              <Text style={styles.distanceText}>
                📏 Jarak (Haversine):{' '}
                {selectedDistance !== null
                  ? `${selectedDistance} KM`
                  : 'GPS belum tersedia'}
              </Text>
              {isMedicalSaved ? (
                <Text style={styles.secureBadge}>
                  🛡️ Rekam Medis: Terproteksi di SecureStore
                </Text>
              ) : null}
            </View>
          </View>

          {/* Panel Pencarian RxJS & Daftar RS */}
          <View
            style={[
              styles.listPane,
              isLandscape ? styles.listPaneLandscape : styles.listPanePortrait,
            ]}
          >
            <View style={styles.searchBox}>
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={handleSearchChange}
                placeholder="Cari IGD / RS terdekat (contoh: UMM, Unisma)..."
                placeholderTextColor="#94A3B8"
                returnKeyType="search"
                clearButtonMode="while-editing"
              />
              {isSearching ? (
                <ActivityIndicator size="small" color="#D32F2F" />
              ) : null}
            </View>

            <View style={styles.filterMetaRow}>
              <View style={styles.filterChips}>
                {FILTER_OPTIONS.map((option) => (
                  <Pressable
                    key={option}
                    style={[
                      styles.filterChip,
                      selectedFilter === option && styles.filterChipActive,
                    ]}
                    onPress={() => handleFilterChange(option)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedFilter === option && styles.filterChipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.telemetryMeta} numberOfLines={1}>
                ● {CONNECTION_LABELS[connectionState]}
                {lastUpdatedAt ? ` • ${lastUpdatedAt}` : ''}
                {backgroundPauseCount > 0 ? ` • BG:${backgroundPauseCount}` : ''}
              </Text>
            </View>

            {searchError ? (
              <Text style={styles.searchError}>{searchError}</Text>
            ) : null}

            <FlatList
              data={enrichedFacilities}
              keyExtractor={keyExtractor}
              renderItem={renderFacilityItem}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={4}
              windowSize={5}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  Tidak ada RS darurat yang cocok dengan "{searchQuery}".
                </Text>
              }
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }
);

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  contentWrapper: { flex: 1 },
  columnLayout: { flexDirection: 'column' },
  rowLayout: { flexDirection: 'row' },
  mapPanePortrait: { flex: 1.15, position: 'relative' },
  mapPaneLandscape: { flex: 1.25, position: 'relative' },
  map: { flex: 1 },
  floatingCard: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 14,
    padding: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  floatingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  floatingTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#D32F2F',
  },
  centerBtn: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  centerBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  distanceText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1976D2',
    marginTop: 4,
  },
  secureBadge: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '700',
    marginTop: 4,
  },
  listPane: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  listPanePortrait: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  listPaneLandscape: {
    flex: 1,
    borderLeftWidth: 1,
    borderLeftColor: '#E2E8F0',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    height: 42,
    fontSize: 13,
    color: '#0F172A',
  },
  filterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  filterChips: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#D32F2F',
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  telemetryMeta: {
    flex: 1,
    textAlign: 'right',
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
  },
  searchError: {
    fontSize: 12,
    color: '#B45309',
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 20,
    fontSize: 13,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    marginHorizontal: 12,
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorText: {
    flex: 1,
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '600',
  },
  retryBtn: {
    backgroundColor: '#D32F2F',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});