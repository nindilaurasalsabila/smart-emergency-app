import React, { useCallback } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  MedicalProfile,
  saveDocumentLocally,
  saveMedicalProfile,
} from '../secureStorage';

interface MedicalProfileFormProps {
  profile: MedicalProfile;
  onChangeProfile: React.Dispatch<React.SetStateAction<MedicalProfile>>;
  onSavedSuccess: () => void;
}

/**
 * Pertemuan 10 & 12:
 * Form Rekam Medis Terenkripsi dengan KeyboardAvoidingView, tata letak responsif,
 * dan Just-In-Time media library permission.
 */
export const MedicalProfileForm = React.memo(
  ({
    profile,
    onChangeProfile,
    onSavedSuccess,
  }: MedicalProfileFormProps) => {
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;

    const updateField = useCallback(
      (field: keyof MedicalProfile, value: string) => {
        onChangeProfile((prev) => ({ ...prev, [field]: value }));
      },
      [onChangeProfile]
    );

    const handlePickDocument = useCallback(async () => {
      try {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Izin Ditolak',
            'Aplikasi membutuhkan izin galeri untuk memilih foto kartu identitas darurat.'
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.7,
        });

        if (!result.canceled && result.assets[0]?.uri) {
          const localSandboxUri = await saveDocumentLocally(result.assets[0].uri);
          onChangeProfile((prev) => ({ ...prev, idCardImageUri: localSandboxUri }));
          Alert.alert(
            'Tersimpan di Sandbox',
            'Foto dokumen berhasil disalin ke Scoped Storage lokal (Offline-Ready)!'
          );
        }
      } catch (err) {
        console.error('handlePickDocument error:', err);
        Alert.alert('Gagal', 'Gagal memilih atau menyimpan berkas ke Scoped Storage.');
      }
    }, [onChangeProfile]);

    const handleSaveProfile = useCallback(async () => {
      if (!profile.fullName.trim() || !profile.bloodType.trim()) {
        Alert.alert('Peringatan', 'Mohon isi Nama Lengkap dan Golongan Darah.');
        return;
      }

      try {
        await saveMedicalProfile(profile);
        onSavedSuccess();
        Alert.alert(
          '🔒 Enkripsi Berhasil',
          'Data medis darurat tersimpan aman di SecureStore (Hardware-Backed) & foto di Scoped Storage.'
        );
      } catch (err) {
        console.error('handleSaveProfile error:', err);
        Alert.alert('Error', 'Gagal menyimpan data terenkripsi.');
      }
    }, [profile, onSavedSuccess]);

    return (
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.formContainer}
          contentContainerStyle={[
            styles.scrollContent,
            isLandscape && styles.scrollContentLandscape,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.formTitle}>
            🔒 Rekam Medis Darurat (Offline-First)
          </Text>
          <Text style={styles.formDesc}>
            Data sensitif disimpan terenkripsi di chip keamanan HP (SecureStore),
            foto di Scoped Storage, dan tetap dapat dibaca tim medis tanpa internet.
          </Text>

          <Text style={styles.label}>Nama Lengkap:</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Nindy Laura"
            value={profile.fullName}
            onChangeText={(txt) => updateField('fullName', txt)}
          />

          <Text style={styles.label}>NIK / Identitas (Sensitif):</Text>
          <TextInput
            style={styles.input}
            placeholder="3507xxxxxxxxxxxx"
            keyboardType="numeric"
            value={profile.nik}
            onChangeText={(txt) => updateField('nik', txt)}
          />

          <Text style={styles.label}>Golongan Darah:</Text>
          <TextInput
            style={styles.input}
            placeholder="A / B / AB / O"
            value={profile.bloodType}
            onChangeText={(txt) => updateField('bloodType', txt)}
          />

          <Text style={styles.label}>Riwayat Alergi Obat / Makanan:</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Alergi Antibiotik Penisilin"
            value={profile.allergies}
            onChangeText={(txt) => updateField('allergies', txt)}
          />

          <Text style={styles.label}>Nomor Darurat Keluarga (Offline Contact):</Text>
          <TextInput
            style={styles.input}
            placeholder="081234567890"
            keyboardType="phone-pad"
            value={profile.emergencyContact}
            onChangeText={(txt) => updateField('emergencyContact', txt)}
          />

          <Text style={styles.label}>
            Foto Kartu Identitas / BPJS (Scoped Storage):
          </Text>
          <TouchableOpacity style={styles.uploadBtn} onPress={handlePickDocument}>
            <Text style={styles.uploadBtnText}>
              📷 Unggah Dokumen (Just-In-Time Izin)
            </Text>
          </TouchableOpacity>

          {profile.idCardImageUri ? (
            <View style={styles.previewBox}>
              <Image
                source={{ uri: profile.idCardImageUri }}
                style={styles.previewImage}
              />
              <Text style={styles.scopedText}>
                📁 Tersimpan di Sandbox: DocumentDirectory
              </Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile}>
            <Text style={styles.saveBtnText}>
              💾 Simpan Terenkripsi ke SecureStore
            </Text>
          </TouchableOpacity>
          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }
);

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  formContainer: { flex: 1 },
  scrollContent: { padding: 20 },
  scrollContentLandscape: { paddingHorizontal: 48 },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A237E',
    marginBottom: 4,
  },
  formDesc: {
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
    lineHeight: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginTop: 10,
    marginBottom: 4,
  },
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
  uploadBtnText: {
    color: '#37474F',
    fontWeight: '600',
    fontSize: 13,
  },
  previewBox: {
    marginTop: 10,
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  scopedText: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: 'bold',
    marginTop: 4,
  },
  saveBtn: {
    backgroundColor: '#D32F2F',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    elevation: 2,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  bottomSpacer: { height: 40 },
});
