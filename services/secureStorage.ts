
import * as SecureStore from 'expo-secure-store';

// Nama kunci penyimpanan
const STORAGE_KEYS = {
  TOKEN: 'smart_health_token',
  NIK: 'smart_health_nik',
  CREDENTIAL: 'smart_health_credential',
};

// Menyimpan token autentikasi
export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEYS.TOKEN, token);
}

// Membaca token
export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(STORAGE_KEYS.TOKEN);
}

// Menghapus token
export async function deleteToken(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN);
}

// Menyimpan NIK
export async function saveNIK(nik: string): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEYS.NIK, nik);
}

// Membaca NIK
export async function getNIK(): Promise<string | null> {
  return await SecureStore.getItemAsync(STORAGE_KEYS.NIK);
}

// Menghapus NIK
export async function deleteNIK(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEYS.NIK);
}

// Menyimpan kredensial
export async function saveCredential(
  credential: string
): Promise<void> {
  await SecureStore.setItemAsync(
    STORAGE_KEYS.CREDENTIAL,
    credential
  );
}

// Membaca kredensial
export async function getCredential(): Promise<string | null> {
  return await SecureStore.getItemAsync(STORAGE_KEYS.CREDENTIAL);
}

// Menghapus kredensial
export async function deleteCredential(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEYS.CREDENTIAL);
}

// Menghapus seluruh data sensitif
export async function clearSecureStorage(): Promise<void> {
  await Promise.all([
    deleteToken(),
    deleteNIK(),
    deleteCredential(),
  ]);
}
