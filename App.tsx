import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import useLocationTracking from './hooks/useLocationTracking';
import useRealtimeEmergency from './hooks/useRealtimeEmergency';
import EmergencyMapView from './components/EmergencyMapView';
import AnimatedSosButton from './components/AnimatedSosButton';
import { SkeletonBox } from './components/SkeletonLoader';
import { hospitals } from './data/hospitals';

import {
  saveToken,
  getToken,
  deleteToken,
  saveNIK,
  getNIK,
  deleteNIK,
} from './services/secureStorage';

import { requestMediaPermission } from './services/permissionService';

import {
  saveLocalFile,
  getLocalFiles,
  deleteLocalFile,
} from './services/localFileStorage';

function MainApp() {
  const { width, height } = useWindowDimensions();
  const isWideLayout = width > height || width >= 768;

  const {
    location,
    error,
    isTracking,
    startTracking,
    stopTracking,
  } = useLocationTracking('normal');

  const {
    units,
    connectionMode,
    sosState,
    networkStatus,
    triggerSos,
    cancelSos,
  } = useRealtimeEmergency(location);

  // State Secure Storage
  const [tokenInput, setTokenInput] = useState('');
  const [nikInput, setNikInput] = useState('');
  const [storageResult, setStorageResult] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // State File System
  const [localFiles, setLocalFiles] = useState<string[]>([]);
  const [fileResult, setFileResult] = useState('');
  const [isFileLoading, setIsFileLoading] = useState(false);

  const handleLocationButton = useCallback(() => {
    if (isTracking) {
      stopTracking();
    } else {
      void startTracking();
    }
  }, [isTracking, startTracking, stopTracking]);

  const handleSosPress = useCallback(async () => {
    if (sosState.status !== 'idle') {
      cancelSos();
      Alert.alert('SOS Dibatalkan', 'Status darurat telah dihentikan.');
      return;
    }

    const result = await triggerSos();
    if (result.status === 'queued-offline') {
      Alert.alert(
        'Mode Offline',
        'Sinyal SOS disimpan ke antrean lokal dan akan dikirim otomatis saat koneksi kembali.'
      );
    } else {
      Alert.alert(
        'Sinyal SOS Terkirim',
        `Unit terdekat (${result.assignedUnitCallSign}) sedang diarahkan ke lokasi Anda.`
      );
    }
  }, [cancelSos, sosState.status, triggerSos]);

  const handleSaveSecureData = async () => {
    if (!tokenInput.trim() || !nikInput.trim()) {
      Alert.alert(
        'Data belum lengkap',
        'Isi token dan NIK terlebih dahulu.'
      );
      return;
    }

    try {
      setIsSaving(true);
      await saveToken(tokenInput.trim());
      await saveNIK(nikInput.trim());

      setStorageResult('Token dan NIK berhasil disimpan secara aman.');
      Alert.alert(
        'Berhasil',
        'Data berhasil disimpan di Secure Storage.'
      );
    } catch (err) {
      console.error('Secure Storage Error:', err);
      setStorageResult('Gagal menyimpan data.');
      Alert.alert('Gagal', 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReadSecureData = async () => {
    try {
      const token = await getToken();
      const nik = await getNIK();

      setStorageResult(
        `Token: ${token ? 'Tersimpan' : 'Belum ada'}\nNIK: ${
          nik ? 'Tersimpan' : 'Belum ada'
        }`
      );
    } catch (err) {
      console.error('Read Secure Storage Error:', err);
      setStorageResult('Gagal membaca data Secure Storage.');
    }
  };

  const handleDeleteSecureData = async () => {
    try {
      await deleteToken();
      await deleteNIK();

      setTokenInput('');
      setNikInput('');
      setStorageResult('Token dan NIK berhasil dihapus.');

      Alert.alert('Berhasil', 'Data Secure Storage telah dihapus.');
    } catch (err) {
      console.error('Delete Secure Storage Error:', err);
      setStorageResult('Gagal menghapus data.');
    }
  };

  const handlePickAndSaveFile = async () => {
    try {
      setIsFileLoading(true);
      setFileResult('');

      const hasPermission = await requestMediaPermission();
      if (!hasPermission) {
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (result.canceled || !result.assets.length) {
        setFileResult('Pemilihan foto dibatalkan.');
        return;
      }

      const selectedPhoto = result.assets[0];
      const extension =
        selectedPhoto.uri.split('.').pop()?.split('?')[0] || 'jpg';
      const fileName = `foto-darurat-${Date.now()}.${extension}`;

      await saveLocalFile(selectedPhoto.uri, fileName);
      const files = await getLocalFiles();
      setLocalFiles(files);

      setFileResult(`Berhasil menyimpan ${fileName}`);
      Alert.alert(
        'Berhasil',
        'Foto berhasil disimpan ke penyimpanan lokal aplikasi.'
      );
    } catch (err) {
      console.error('File System Error:', err);
      setFileResult('Gagal menyimpan foto.');
      Alert.alert('Gagal', 'Terjadi kesalahan saat menyimpan foto.');
    } finally {
      setIsFileLoading(false);
    }
  };

  const handleReadLocalFiles = async () => {
    try {
      setIsFileLoading(true);
      const files = await getLocalFiles();
      setLocalFiles(files);

      setFileResult(
        files.length > 0
          ? `${files.length} file ditemukan.`
          : 'Belum ada file tersimpan.'
      );
    } catch (err) {
      console.error('Read File Error:', err);
      setFileResult('Gagal membaca daftar file.');
    } finally {
      setIsFileLoading(false);
    }
  };

  const handleDeleteLocalFile = async (fileName: string) => {
    try {
      await deleteLocalFile(fileName);
      const files = await getLocalFiles();
      setLocalFiles(files);

      setFileResult(`File ${fileName} berhasil dihapus.`);
      Alert.alert('Berhasil', 'File berhasil dihapus.');
    } catch (err) {
      console.error('Delete File Error:', err);
      Alert.alert('Gagal', 'File tidak berhasil dihapus.');
    }
  };

  const connectionLabel =
    connectionMode === 'websocket'
      ? 'WebSocket Aktif'
      : connectionMode === 'offline-fallback'
      ? 'Offline Fallback'
      : 'Live Stream';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            isWideLayout && styles.scrollContentWide,
          ]}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <View>
              <Text style={styles.brand}>SMART HEALTH</Text>
              <Text style={styles.headerSubtitle}>
                Emergency Response System
              </Text>
            </View>

            <View style={styles.headerRight}>
              <View
                style={[
                  styles.realtimeBadge,
                  networkStatus.isOffline && styles.realtimeBadgeOffline,
                ]}
              >
                <View
                  style={[
                    styles.realtimeDot,
                    networkStatus.isOffline && styles.realtimeDotOffline,
                  ]}
                />
                <Text style={styles.realtimeBadgeText}>
                  {connectionLabel}
                </Text>
              </View>

              <View style={styles.profile}>
                <Text style={styles.profileText}>SH</Text>
              </View>
            </View>
          </View>

          {/* OFFLINE FALLBACK BANNER */}
          {networkStatus.isOffline ? (
            <View style={styles.offlineBanner}>
              <Text style={styles.offlineBannerTitle}>
                Koneksi Internet Terputus ({networkStatus.connectionType})
              </Text>
              <Text style={styles.offlineBannerText}>
                Menampilkan data fasilitas kesehatan & dokumen lokal
                tersimpan.
                {sosState.pendingQueueCount > 0
                  ? ` ${sosState.pendingQueueCount} sinyal SOS menunggu sinkronisasi.`
                  : ''}
              </Text>
            </View>
          ) : null}

          {/* GREETING */}
          <View style={styles.greetingSection}>
            <Text style={styles.greeting}>Selamat datang</Text>
            <Text style={styles.greetingDescription}>
              Pastikan lokasi aktif untuk memantau unit ambulans real-time
              dan informasi fasilitas kesehatan di sekitar Anda.
            </Text>
          </View>

          {/* TOP GRID: LOCATION + SOS (SIDE-BY-SIDE IN LANDSCAPE/TABLET) */}
          <View style={isWideLayout ? styles.wideGrid : undefined}>
            {/* LOCATION */}
            <View
              style={[
                styles.locationSection,
                isWideLayout && styles.wideCard,
              ]}
            >
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Lokasi saya</Text>

                <View style={styles.statusContainer}>
                  <View
                    style={[
                      styles.statusDot,
                      isTracking && styles.statusActive,
                    ]}
                  />
                  <Text style={styles.statusText}>
                    {isTracking ? 'GPS aktif' : 'GPS nonaktif'}
                  </Text>
                </View>
              </View>

              {location ? (
                <View style={styles.coordinateContainer}>
                  <Text style={styles.coordinateText}>
                    {location.coords.latitude.toFixed(6)},{' '}
                    {location.coords.longitude.toFixed(6)}
                  </Text>
                </View>
              ) : (
                <Text style={styles.mutedText}>
                  Lokasi belum terdeteksi
                </Text>
              )}

              <TouchableOpacity
                style={styles.locationButton}
                onPress={handleLocationButton}
                activeOpacity={0.8}
              >
                <Text style={styles.locationButtonText}>
                  {isTracking ? 'Hentikan pelacakan' : 'Aktifkan lokasi'}
                </Text>
              </TouchableOpacity>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </View>

            {/* EMERGENCY SOS */}
            <View
              style={[
                styles.emergencySection,
                isWideLayout && styles.wideCard,
              ]}
            >
              <Text style={styles.sectionTitle}>Bantuan darurat</Text>
              <Text style={styles.emergencyDescription}>
                Tekan tombol SOS untuk mengirim sinyal darurat real-time ke
                relawan dan unit ambulans terdekat.
              </Text>

              <AnimatedSosButton
                status={sosState.status}
                onPress={handleSosPress}
              />

              {sosState.assignedUnitCallSign ? (
                <Text style={styles.sosActiveNote}>
                  Unit terhubung: {sosState.assignedUnitCallSign}
                </Text>
              ) : (
                <Text style={styles.sosNote}>
                  {units.length} unit responder aktif terpantau di sekitar
                  Anda.
                </Text>
              )}
            </View>
          </View>

          {/* STORAGE GRID: SECURE STORAGE + FILE SYSTEM */}
          <View style={isWideLayout ? styles.wideGrid : undefined}>
            {/* SECURE STORAGE */}
            <View
              style={[
                styles.storageSection,
                isWideLayout && styles.wideCard,
              ]}
            >
              <Text style={styles.sectionTitle}>Secure Storage</Text>
              <Text style={styles.storageDescription}>
                Penyimpanan data sensitif secara terenkripsi menggunakan
                Expo SecureStore.
              </Text>

              <Text style={styles.inputLabel}>Token pengujian</Text>
              <TextInput
                style={styles.storageInput}
                value={tokenInput}
                onChangeText={setTokenInput}
                placeholder="Masukkan token contoh"
                autoCapitalize="none"
                secureTextEntry
              />

              <Text style={styles.inputLabel}>NIK pengujian</Text>
              <TextInput
                style={styles.storageInput}
                value={nikInput}
                onChangeText={setNikInput}
                placeholder="Masukkan NIK contoh"
                keyboardType="numeric"
                secureTextEntry
              />

              <TouchableOpacity
                style={[
                  styles.storageButton,
                  isSaving && styles.disabledButton,
                ]}
                onPress={handleSaveSecureData}
                disabled={isSaving}
              >
                <Text style={styles.storageButtonText}>
                  {isSaving ? 'Menyimpan...' : 'Simpan Data'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.storageSecondaryButton}
                onPress={handleReadSecureData}
              >
                <Text style={styles.storageSecondaryText}>Baca Data</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.storageDeleteButton}
                onPress={handleDeleteSecureData}
              >
                <Text style={styles.storageDeleteText}>Hapus Data</Text>
              </TouchableOpacity>

              {storageResult ? (
                <Text style={styles.storageResult}>{storageResult}</Text>
              ) : null}
            </View>

            {/* FILE SYSTEM */}
            <View
              style={[
                styles.storageSection,
                isWideLayout && styles.wideCard,
              ]}
            >
              <Text style={styles.sectionTitle}>Local File Storage</Text>
              <Text style={styles.storageDescription}>
                Penyimpanan foto ke folder privat aplikasi menggunakan
                Scoped Storage (Expo FileSystem).
              </Text>

              <TouchableOpacity
                style={[
                  styles.storageButton,
                  isFileLoading && styles.disabledButton,
                ]}
                onPress={handlePickAndSaveFile}
                disabled={isFileLoading}
              >
                <Text style={styles.storageButtonText}>
                  {isFileLoading ? 'Memproses...' : 'Pilih Foto dan Simpan'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.storageSecondaryButton}
                onPress={handleReadLocalFiles}
                disabled={isFileLoading}
              >
                <Text style={styles.storageSecondaryText}>
                  Lihat File Tersimpan
                </Text>
              </TouchableOpacity>

              {fileResult ? (
                <Text style={styles.storageResult}>{fileResult}</Text>
              ) : null}

              <Text style={[styles.inputLabel, { marginTop: 15 }]}>
                Daftar File
              </Text>

              {isFileLoading ? (
                <View style={styles.fileSkeletonGroup}>
                  <SkeletonBox height={36} borderRadius={7} />
                  <SkeletonBox height={36} borderRadius={7} />
                </View>
              ) : localFiles.length === 0 ? (
                <Text style={styles.mutedText}>
                  Belum ada file tersimpan.
                </Text>
              ) : (
                localFiles.map((fileName) => (
                  <View key={fileName} style={styles.fileItem}>
                    <Text style={styles.fileName}>{fileName}</Text>

                    <TouchableOpacity
                      style={styles.fileDeleteButton}
                      onPress={() => handleDeleteLocalFile(fileName)}
                    >
                      <Text style={styles.fileDeleteText}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </View>

          {/* HOSPITAL MAP & REAL-TIME UNITS */}
          <View style={styles.mapSection}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Fasilitas kesehatan & Responder
                </Text>
                <Text style={styles.mutedText}>
                  Pasuruan, Malang, Surabaya • {units.length} unit aktif
                </Text>
              </View>

              <Text style={styles.totalHospitals}>
                {hospitals.length} data
              </Text>
            </View>

            <View style={styles.mapContainer}>
              <EmergencyMapView
                location={location}
                hospitals={hospitals}
                responderUnits={units}
                isOffline={networkStatus.isOffline}
              />
            </View>
          </View>

          {/* FOOTER */}
          <View style={styles.footer}>
            <Text style={styles.footerTitle}>Smart Health</Text>
            <Text style={styles.footerText}>
              Sistem informasi lokasi fasilitas kesehatan dan responder
              real-time untuk mendukung respons keadaan darurat medis.
            </Text>
            <Text style={styles.footerDisclaimer}>
              Jarak yang ditampilkan merupakan jarak garis lurus, bukan
              estimasi waktu perjalanan.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  scrollContentWide: {
    paddingHorizontal: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  realtimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E9F7F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    gap: 6,
  },
  realtimeBadgeOffline: {
    backgroundColor: '#FFF3E0',
  },
  realtimeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#269B69',
  },
  realtimeDotOffline: {
    backgroundColor: '#D9822B',
  },
  realtimeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#263640',
  },
  brand: {
    color: '#183B56',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headerSubtitle: {
    color: '#7B8790',
    fontSize: 11,
    marginTop: 3,
  },
  profile: {
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: '#EAF0F4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileText: {
    color: '#183B56',
    fontWeight: '700',
    fontSize: 13,
  },
  offlineBanner: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FFF8EC',
    borderWidth: 1,
    borderColor: '#F5D6A7',
  },
  offlineBannerTitle: {
    color: '#9A540E',
    fontSize: 12,
    fontWeight: '700',
  },
  offlineBannerText: {
    color: '#7D4B16',
    fontSize: 11,
    marginTop: 3,
    lineHeight: 16,
  },
  greetingSection: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 18,
  },
  greeting: {
    color: '#202B33',
    fontSize: 22,
    fontWeight: '700',
  },
  greetingDescription: {
    color: '#75818A',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  wideGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 12,
    gap: 12,
    marginBottom: 8,
  },
  wideCard: {
    flex: 1,
    marginHorizontal: 0,
  },
  locationSection: {
    marginHorizontal: 20,
    padding: 16,
    backgroundColor: '#F7F9FA',
    borderRadius: 12,
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#263640',
    fontSize: 16,
    fontWeight: '700',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#A0A8AE',
    marginRight: 6,
  },
  statusActive: {
    backgroundColor: '#269B69',
  },
  statusText: {
    color: '#65727B',
    fontSize: 11,
  },
  coordinateContainer: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 7,
  },
  coordinateText: {
    color: '#485963',
    fontSize: 12,
  },
  mutedText: {
    color: '#87939B',
    fontSize: 12,
    marginTop: 4,
  },
  locationButton: {
    backgroundColor: '#244C68',
    paddingVertical: 11,
    borderRadius: 7,
    alignItems: 'center',
    marginTop: 12,
  },
  locationButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 8,
  },
  emergencySection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginBottom: 22,
  },
  emergencyDescription: {
    color: '#7B8790',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 14,
  },
  sosNote: {
    color: '#929BA1',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
  sosActiveNote: {
    color: '#1E824C',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
  },
  storageSection: {
    marginHorizontal: 20,
    marginBottom: 22,
    padding: 16,
    backgroundColor: '#F7F9FA',
    borderRadius: 12,
  },
  storageDescription: {
    color: '#7B8790',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 15,
  },
  inputLabel: {
    color: '#344B5B',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  storageInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E6E9',
    borderRadius: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 13,
  },
  storageButton: {
    backgroundColor: '#244C68',
    padding: 12,
    borderRadius: 7,
    alignItems: 'center',
    marginBottom: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  storageButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  storageSecondaryButton: {
    backgroundColor: '#E5EDF2',
    padding: 12,
    borderRadius: 7,
    alignItems: 'center',
    marginBottom: 8,
  },
  storageSecondaryText: {
    color: '#244C68',
    fontWeight: '600',
  },
  storageDeleteButton: {
    backgroundColor: '#FCEAEA',
    padding: 12,
    borderRadius: 7,
    alignItems: 'center',
  },
  storageDeleteText: {
    color: '#C03939',
    fontWeight: '600',
  },
  storageResult: {
    color: '#344B5B',
    fontSize: 12,
    marginTop: 12,
    lineHeight: 19,
  },
  fileSkeletonGroup: {
    gap: 8,
    marginTop: 6,
  },
  fileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 7,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E1E6E9',
  },
  fileName: {
    flex: 1,
    color: '#344B5B',
    fontSize: 11,
    marginRight: 10,
  },
  fileDeleteButton: {
    backgroundColor: '#FCEAEA',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  fileDeleteText: {
    color: '#C03939',
    fontSize: 11,
    fontWeight: '600',
  },
  mapSection: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  mapContainer: {
    minHeight: 350,
    marginTop: 12,
  },
  totalHospitals: {
    color: '#244C68',
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    paddingHorizontal: 22,
    paddingTop: 16,
  },
  footerTitle: {
    color: '#344B5B',
    fontSize: 13,
    fontWeight: '700',
  },
  footerText: {
    color: '#8A959C',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  footerDisclaimer: {
    color: '#A0A8AE',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
  },
});
