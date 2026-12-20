
import { Alert } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

// Izin kamera
export async function requestCameraPermission(): Promise<boolean> {
  const permission =
    await ImagePicker.requestCameraPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      'Izin Kamera Dibutuhkan',
      'Izinkan kamera untuk mengambil foto kondisi darurat.'
    );
    return false;
  }

  return true;
}

// Izin lokasi
export async function requestLocationPermission(): Promise<boolean> {
  const permission =
    await Location.requestForegroundPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      'Izin Lokasi Dibutuhkan',
      'Izinkan lokasi untuk menemukan rumah sakit terdekat.'
    );
    return false;
  }

  return true;
}

// Izin galeri
export async function requestMediaPermission(): Promise<boolean> {
  const permission =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      'Izin Galeri Dibutuhkan',
      'Izinkan galeri untuk memilih foto atau dokumen.'
    );
    return false;
  }

  return true;
}
