import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNetworkState } from 'expo-network';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useLocationTracking } from './useLocationTracking';
import { getMedicalProfile, MedicalProfile } from './secureStorage';
import { EmergencyMapView } from './components/EmergencyMapView';
import { MedicalProfileForm } from './components/MedicalProfileForm';

const INITIAL_PROFILE: MedicalProfile = {
  fullName: '',
  nik: '',
  bloodType: '',
  allergies: '',
  emergencyContact: '',
  idCardImageUri: '',
};

function MainShell() {
  const [activeTab, setActiveTab] = useState<'map' | 'medical'>('map');
  const { location, errorMsg, isLoading: isLocLoading, retryTracking } =
    useLocationTracking(10);

  const networkState = useNetworkState();
  const isOffline =
    networkState.isConnected === false ||
    networkState.isInternetReachable === false;

  const [profile, setProfile] = useState<MedicalProfile>(INITIAL_PROFILE);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Ambil data terenkripsi saat aplikasi dibuka (Offline-First)
  useEffect(() => {
    let isMounted = true;

    async function loadSecureData() {
      try {
        const savedData = await getMedicalProfile();
        if (isMounted && savedData) {
          setProfile(savedData);
          setIsSaved(true);
        }
      } catch (e) {
        console.error('Gagal membaca SecureStore', e);
      }
    }

    loadSecureData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectMapTab = useCallback(() => setActiveTab('map'), []);
  const handleSelectMedicalTab = useCallback(() => setActiveTab('medical'), []);
  const handleSavedSuccess = useCallback(() => setIsSaved(true), []);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      {/* Tab Navigasi Atas */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'map' && styles.tabActive]}
          onPress={handleSelectMapTab}
        >
          <Text
            style={[styles.tabText, activeTab === 'map' && styles.tabTextActive]}
          >
            🗺️ Peta Darurat
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'medical' && styles.tabActive]}
          onPress={handleSelectMedicalTab}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'medical' && styles.tabTextActive,
            ]}
          >
            🛡️ Rekam Medis (Enkripsi)
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'map' ? (
        <EmergencyMapView
          location={location}
          errorMsg={errorMsg}
          isLocLoading={isLocLoading}
          isOffline={isOffline}
          isMedicalSaved={isSaved}
          onRetryLocation={retryTracking}
        />
      ) : (
        <MedicalProfileForm
          profile={profile}
          onChangeProfile={setProfile}
          onSavedSuccess={handleSavedSuccess}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    elevation: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: '#D32F2F' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#666' },
  tabTextActive: { color: '#D32F2F', fontWeight: 'bold' },
});
