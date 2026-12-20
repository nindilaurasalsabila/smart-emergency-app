
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';

import useLocationTracking from './hooks/useLocationTracking';
import EmergencyMapView from './components/EmergencyMapView';
import { hospitals } from './data/hospitals';

import {
  saveToken,
  getToken,
  deleteToken,
  saveNIK,
  getNIK,
  deleteNIK,
} from './services/secureStorage';

import {
  requestMediaPermission,
} from './services/permissionService';

import {
  saveLocalFile,
  getLocalFiles,
  deleteLocalFile,
} from './services/localFileStorage';

export default function App() {
  const {
    location,
    error,
    isTracking,
    startTracking,
    stopTracking,
  } = useLocationTracking('normal');

  // State Secure Storage
  const [tokenInput, setTokenInput] = useState('');
  const [nikInput, setNikInput] = useState('');
  const [storageResult, setStorageResult] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // State File System
  const [localFiles, setLocalFiles] = useState<string[]>([]);
  const [fileResult, setFileResult] = useState('');
  const [isFileLoading, setIsFileLoading] = useState(false);

  // Mengaktifkan dan menghentikan pelacakan lokasi
  const handleLocationButton = () => {
    if (isTracking) {
      stopTracking();
    } else {
      startTracking();
    }
  };

  // Menyimpan token dan NIK ke Secure Storage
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

      setStorageResult(
        'Token dan NIK berhasil disimpan secara aman.'
      );

      Alert.alert(
        'Berhasil',
        'Data berhasil disimpan di Secure Storage.'
      );
    } catch (err) {
      console.error('Secure Storage Error:', err);
      setStorageResult('Gagal menyimpan data.');

      Alert.alert(
        'Gagal',
        'Terjadi kesalahan saat menyimpan data.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Membaca status token dan NIK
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

  // Menghapus token dan NIK
  const handleDeleteSecureData = async () => {
    try {
      await deleteToken();
      await deleteNIK();

      setTokenInput('');
      setNikInput('');
      setStorageResult('Token dan NIK berhasil dihapus.');

      Alert.alert(
        'Berhasil',
        'Data Secure Storage telah dihapus.'
      );
    } catch (err) {
      console.error('Delete Secure Storage Error:', err);
      setStorageResult('Gagal menghapus data.');
    }
  };

  // Memilih foto dari galeri dan menyimpannya ke documentDirectory
  const handlePickAndSaveFile = async () => {
    try {
      setIsFileLoading(true);
      setFileResult('');

      // Meminta izin galeri saat tombol digunakan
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

      // Menyalin foto ke folder privat aplikasi
      await saveLocalFile(selectedPhoto.uri, fileName);

      // Memperbarui daftar file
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

      Alert.alert(
        'Gagal',
        'Terjadi kesalahan saat menyimpan foto.'
      );
    } finally {
      setIsFileLoading(false);
    }
  };

  // Membaca daftar file dalam documentDirectory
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

  // Menghapus satu file dari documentDirectory
  const handleDeleteLocalFile = async (fileName: string) => {
    try {
      await deleteLocalFile(fileName);

      const files = await getLocalFiles();
      setLocalFiles(files);

      setFileResult(`File ${fileName} berhasil dihapus.`);

      Alert.alert(
        'Berhasil',
        'File berhasil dihapus.'
      );
    } catch (err) {
      console.error('Delete File Error:', err);

      Alert.alert(
        'Gagal',
        'File tidak berhasil dihapus.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>SMART HEALTH</Text>
            <Text style={styles.headerSubtitle}>
              Emergency Response System
            </Text>
          </View>

          <View style={styles.profile}>
            <Text style={styles.profileText}>SH</Text>
          </View>
        </View>

        {/* GREETING */}
        <View style={styles.greetingSection}>
          <Text style={styles.greeting}>Selamat datang</Text>
          <Text style={styles.greetingDescription}>
            Pastikan lokasi aktif untuk mendapatkan informasi
            fasilitas kesehatan di sekitar Anda.
          </Text>
        </View>

        {/* LOCATION */}
        <View style={styles.locationSection}>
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
              {isTracking
                ? 'Hentikan pelacakan'
                : 'Aktifkan lokasi'}
            </Text>
          </TouchableOpacity>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}
        </View>

        {/* EMERGENCY */}
        <View style={styles.emergencySection}>
          <Text style={styles.sectionTitle}>
            Bantuan darurat
          </Text>

          <Text style={styles.emergencyDescription}>
            Jika mengalami kondisi darurat, hubungi layanan
            bantuan medis atau nomor darurat setempat.
          </Text>

          <View style={styles.sosButton}>
            <Text style={styles.sosTitle}>SOS</Text>
            <Text style={styles.sosSubtitle}>
              FITUR DALAM PENGEMBANGAN
            </Text>
          </View>

          <Text style={styles.sosNote}>
            Tombol SOS belum mengirim permintaan bantuan.
          </Text>
        </View>

        {/* SECURE STORAGE */}
        <View style={styles.storageSection}>
          <Text style={styles.sectionTitle}>
            Secure Storage
          </Text>

          <Text style={styles.storageDescription}>
            Pengujian penyimpanan data sensitif secara lokal
            menggunakan Expo SecureStore.
          </Text>

          <Text style={styles.inputLabel}>
            Token pengujian
          </Text>

          <TextInput
            style={styles.storageInput}
            value={tokenInput}
            onChangeText={setTokenInput}
            placeholder="Masukkan token contoh"
            autoCapitalize="none"
            secureTextEntry
          />

          <Text style={styles.inputLabel}>
            NIK pengujian
          </Text>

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
            <Text style={styles.storageSecondaryText}>
              Baca Data
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.storageDeleteButton}
            onPress={handleDeleteSecureData}
          >
            <Text style={styles.storageDeleteText}>
              Hapus Data
            </Text>
          </TouchableOpacity>

          {storageResult ? (
            <Text style={styles.storageResult}>
              {storageResult}
            </Text>
          ) : null}
        </View>

        {/* FILE SYSTEM */}
        <View style={styles.storageSection}>
          <Text style={styles.sectionTitle}>
            Local File Storage
          </Text>

          <Text style={styles.storageDescription}>
            Pengujian penyimpanan foto ke folder privat aplikasi
            menggunakan Expo FileSystem.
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
              {isFileLoading
                ? 'Memproses...'
                : 'Pilih Foto dan Simpan'}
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
            <Text style={styles.storageResult}>
              {fileResult}
            </Text>
          ) : null}

          <Text style={[styles.inputLabel, { marginTop: 15 }]}>
            Daftar File
          </Text>

          {localFiles.length === 0 ? (
            <Text style={styles.mutedText}>
              Belum ada file tersimpan.
            </Text>
          ) : (
            localFiles.map((fileName) => (
              <View key={fileName} style={styles.fileItem}>
                <Text style={styles.fileName}>
                  {fileName}
                </Text>

                <TouchableOpacity
                  style={styles.fileDeleteButton}
                  onPress={() => handleDeleteLocalFile(fileName)}
                >
                  <Text style={styles.fileDeleteText}>
                    Hapus
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* HOSPITAL MAP */}
        <View style={styles.mapSection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Fasilitas kesehatan
              </Text>
              <Text style={styles.mutedText}>
                Data Pasuruan, Malang, dan Surabaya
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
            />
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerTitle}>
            Smart Health
          </Text>

          <Text style={styles.footerText}>
            Sistem informasi lokasi fasilitas kesehatan untuk
            mendukung respons keadaan darurat medis.
          </Text>

          <Text style={styles.footerDisclaimer}>
            Jarak yang ditampilkan merupakan jarak garis lurus,
            bukan estimasi waktu perjalanan.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 28,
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
  greetingSection: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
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
  locationSection: {
    marginHorizontal: 20,
    padding: 16,
    backgroundColor: '#F7F9FA',
    borderRadius: 12,
    marginBottom: 25,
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
    paddingHorizontal: 22,
    marginBottom: 30,
  },
  emergencyDescription: {
    color: '#7B8790',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 18,
  },
  sosButton: {
    width: 142,
    height: 142,
    borderRadius: 71,
    backgroundColor: '#D93636',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 6,
    borderColor: '#F8DCDC',
    elevation: 3,
  },
  sosTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 2,
  },
  sosSubtitle: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
    marginTop: 3,
  },
  sosNote: {
    color: '#929BA1',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12,
  },
  storageSection: {
    marginHorizontal: 20,
    marginBottom: 25,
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
