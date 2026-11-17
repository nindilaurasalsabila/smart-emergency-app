import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import { useLocationTracking } from './useLocationTracking';
import { calculateHaversineDistance, Coordinates } from './haversine';
import {
  saveMedicalProfile,
  getMedicalProfile,
  saveDocumentLocally,
  MedicalProfile,
} from './secureStorage';

// Titik RS PKU Muhammadiyah / RS Terdekat
const EMERGENCY_HOSPITAL: Coordinates & { name: string } = {
  name: 'RS PKU Muhammadiyah (IGD 24 Jam)',
  latitude: -7.7989,
  longitude: 110.3644,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'medical'>('map');
  const { location, errorMsg, isLoading: isLocLoading } = useLocationTracking(10);

  // State Rekam Medis Terenkripsi
  const [profile, setProfile] = useState<MedicalProfile>({
    fullName: '',
    nik: '',
    bloodType: '',
    allergies: '',
    emergencyContact: '',
    idCardImageUri: '',
  });
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // 1. Ambil data terenkripsi saat aplikasi dibuka (Offline-First)
  useEffect(() => {
    async function loadSecureData() {
      try {
        const savedData = await getMedicalProfile();
        if (savedData) {
          setProfile(savedData);
          setIsSaved(true);
        }
      } catch (e) {
        console.error('Gagal membaca SecureStore', e);
      }
    }
    loadSecureData();
  }, []);

  // Hitung jarak Haversine (16ms optimization)
  const distance = useMemo(() => {
    if (!location) return null;
    return calculateHaversineDistance(location, EMERGENCY_HOSPITAL);
  }, [location]);

  // 2. Just-In-Time Runtime Permission: Minta izin galeri/kamera HANYA saat tombol ditekan
  const handlePickDocument = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Izin Ditolak',
        'Aplikasi membutuhkan izin galeri untuk memilih foto kartu identitas darurat.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0].uri) {
      try {
        // Simpan ke Scoped Storage Sandbox (expo-file-system)
        const localSandboxUri = await saveDocumentLocally(result.assets[0].uri);
        setProfile((prev) => ({ ...prev, idCardImageUri: localSandboxUri }));
        Alert.alert(
          'Tersimpan di Sandbox',
          'Foto dokumen berhasil disalin ke Scoped Storage lokal (Offline-Ready)!'
        );
      } catch (err) {
        Alert.alert('Gagal', 'Gagal menyimpan berkas ke Scoped Storage.');
      }
    }
  };

  // 3. Simpan data medis ke Hardware-Backed SecureStore
  const handleSaveProfile = async () => {
    if (!profile.fullName || !profile.bloodType) {
      Alert.alert('Peringatan', 'Mohon isi Nama Lengkap dan Golongan Darah.');
      return;
    }

    try {
      await saveMedicalProfile(profile);
      setIsSaved(true);
      Alert.alert(
        '🔒 Enkripsi Berhasil',
        'Data medis darurat tersimpan aman di SecureStore (Hardware-Backed) & foto di Scoped Storage.'
      );
    } catch (err) {
      Alert.alert('Error', 'Gagal menyimpan data terenkripsi.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Tab Navigasi Atas */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'map' && styles.tabActive]}
          onPress={() => setActiveTab('map')}
        >
          <Text style={[styles.tabText, activeTab === 'map' && styles.tabTextActive]}>
            🗺️ Peta Darurat
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'medical' && styles.tabActive]}
          onPress={() => setActiveTab('medical')}
        >
          <Text style={[styles.tabText, activeTab === 'medical' && styles.tabTextActive]}>
            🛡️ Rekam Medis (Enkripsi)
          </Text>
        </TouchableOpacity>
      </View>

      {/* TAMPILAN 1: PETA DARURAT (PERTEMUAN 9) */}
      {activeTab === 'map' && (
        <View style={styles.flex1}>
          {isLocLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#D32F2F" />
              <Text style={{ marginTop: 10 }}>Mendeteksi Lokasi GPS...</Text>
            </View>
          ) : errorMsg || !location ? (
            <View style={styles.center}>
              <Text style={{ color: 'red' }}>{errorMsg || 'Lokasi tidak ditemukan'}</Text>
            </View>
          ) : (
            <>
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
                <Marker
                  coordinate={location}
                  title="Posisi Korban"
                  pinColor="#D32F2F"
                />
                <Marker
                  coordinate={EMERGENCY_HOSPITAL}
                  title={EMERGENCY_HOSPITAL.name}
                  pinColor="#1976D2"
                />
              </MapView>

              {/* Status Ringkas */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>🚨 Tanggap Darurat Medis (SDG 3)</Text>
                <Text style={styles.infoText}>
                  🏥 RS Terdekat: {EMERGENCY_HOSPITAL.name}
                </Text>
                <Text style={styles.distanceText}>
                  📏 Jarak (Haversine): {distance} KM
                </Text>
                {isSaved && (
                  <Text style={styles.secureBadge}>
                    🛡️ Rekam Medis: Terproteksi di SecureStore
                  </Text>
                )}
              </View>
            </>
          )}
        </View>
      )}

      {/* TAMPILAN 2: REKAM MEDIS TERENKRIPSI (PERTEMUAN 10) */}
      {activeTab === 'medical' && (
        <ScrollView style={styles.formContainer}>
          <Text style={styles.formTitle}>🔒 Rekam Medis Darurat (Offline-First)</Text>
          <Text style={styles.formDesc}>
            Data sensitif disimpan terenkripsi di chip keamanan HP (SecureStore), foto di
            Scoped Storage, dan tetap dapat dibaca tim medis tanpa internet.
          </Text>

          <Text style={styles.label}>Nama Lengkap:</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Nindy Laura"
            value={profile.fullName}
            onChangeText={(txt) => setProfile({ ...profile, fullName: txt })}
          />

          <Text style={styles.label}>NIK / Identitas (Sensitif):</Text>
          <TextInput
            style={styles.input}
            placeholder="3507xxxxxxxxxxxx"
            keyboardType="numeric"
            value={profile.nik}
            onChangeText={(txt) => setProfile({ ...profile, nik: txt })}
          />

          <Text style={styles.label}>Golongan Darah:</Text>
          <TextInput
            style={styles.input}
            placeholder="A / B / AB / O"
            value={profile.bloodType}
            onChangeText={(txt) => setProfile({ ...profile, bloodType: txt })}
          />

          <Text style={styles.label}>Riwayat Alergi Obat / Makanan:</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Alergi Antibiotik Penisilin"
            value={profile.allergies}
            onChangeText={(txt) => setProfile({ ...profile, allergies: txt })}
          />

          <Text style={styles.label}>Nomor Darurat Keluarga (Offline Contact):</Text>
          <TextInput
            style={styles.input}
            placeholder="081234567890"
            keyboardType="phone-pad"
            value={profile.emergencyContact}
            onChangeText={(txt) => setProfile({ ...profile, emergencyContact: txt })}
          />

          {/* Scoped Storage: Upload Foto Dokumen/KTP */}
          <Text style={styles.label}>Foto Kartu Identitas / BPJS (Scoped Storage):</Text>
          <TouchableOpacity style={styles.uploadBtn} onPress={handlePickDocument}>
            <Text style={styles.uploadBtnText}>📷 Unggah Dokumen (Just-In-Time Izin)</Text>
          </TouchableOpacity>

          {profile.idCardImageUri ? (
            <View style={styles.previewBox}>
              <Image source={{ uri: profile.idCardImageUri }} style={styles.previewImage} />
              <Text style={styles.scopedText}>📁 Tersimpan di Sandbox: DocumentDirectory</Text>
            </View>
          ) : null}

          {/* Tombol Simpan Enkripsi */}
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile}>
            <Text style={styles.saveBtnText}>💾 Simpan Terenkripsi ke SecureStore</Text>
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  flex1: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    paddingTop: 45,
    backgroundColor: '#fff',
    elevation: 3,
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
  map: { flex: 1 },
  card: {
    position: 'absolute',
    bottom: 25,
    left: 16,
    right: 16,
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 16,
    elevation: 5,
  },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: '#D32F2F', marginBottom: 4 },
  infoText: { fontSize: 13, color: '#333' },
  distanceText: { fontSize: 14, fontWeight: 'bold', color: '#1976D2', marginTop: 4 },
  secureBadge: { fontSize: 12, color: '#2E7D32', fontWeight: 'bold', marginTop: 6 },
  formContainer: { flex: 1, padding: 20 },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: '#1A237E', marginBottom: 4 },
  formDesc: { fontSize: 12, color: '#666', marginBottom: 16, lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginTop: 10, marginBottom: 4 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  uploadBtn: {
    backgroundColor: '#ECEFF1',
    borderWidth: 1,
    borderColor: '#B0BEC5',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  uploadBtnText: { color: '#37474F', fontWeight: '600', fontSize: 13 },
  previewBox: { marginTop: 10, alignItems: 'center' },
  previewImage: { width: '100%', height: 160, borderRadius: 8, resizeMode: 'cover' },
  scopedText: { fontSize: 11, color: '#2E7D32', fontWeight: 'bold', marginTop: 4 },
  saveBtn: {
    backgroundColor: '#D32F2F',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    elevation: 2,
  },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});