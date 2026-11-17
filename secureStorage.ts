import * as SecureStore from 'expo-secure-store';
// Menggunakan modul legacy agar documentDirectory berjalan sempurna di Expo SDK terbaru
import * as FileSystem from 'expo-file-system/legacy';

export interface MedicalProfile {
  fullName: string;
  nik: string;
  bloodType: string;
  allergies: string;
  emergencyContact: string;
  idCardImageUri?: string;
}

const SECURE_KEY = 'EMERGENCY_MEDICAL_PROFILE';

/**
 * 1. ENKRIPSI DATA SENSITIF (Hardware-backed SecureStore)
 * Menyimpan data NIK, Alergi, dll secara terenkripsi di chip keamanan HP.
 */
export async function saveMedicalProfile(profile: MedicalProfile): Promise<void> {
  const jsonValue = JSON.stringify(profile);
  await SecureStore.setItemAsync(SECURE_KEY, jsonValue);
}

/**
 * Membaca & mendekripsi data rekam medis saat aplikasi dibuka
 */
export async function getMedicalProfile(): Promise<MedicalProfile | null> {
  const jsonValue = await SecureStore.getItemAsync(SECURE_KEY);
  if (!jsonValue) return null;
  return JSON.parse(jsonValue) as MedicalProfile;
}

/**
 * 2. SCOPED STORAGE SANDBOX (expo-file-system documentDirectory)
 * Menyimpan foto kartu ke folder internal aplikasi (sandbox) secara offline.
 */
export async function saveDocumentLocally(sourceUri: string): Promise<string> {
  const folder = FileSystem.documentDirectory || '';
  const fileName = `medical_id_${Date.now()}.jpg`;
  const destinationUri = `${folder}${fileName}`;

  await FileSystem.copyAsync({
    from: sourceUri,
    to: destinationUri,
  });

  return destinationUri;
}