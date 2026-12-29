
import { Alert, Linking } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

function showPermissionDeniedAlert(
  title: string,
  message: string,
  canAskAgain: boolean
): void {
  if (!canAskAgain) {
    Alert.alert(title, `${message} Aktifkan izin melalui Pengaturan.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Buka Pengaturan',
        onPress: () => {
          void Linking.openSettings();
        },
      },
    ]);
    return;
  }

  Alert.alert(title, message);
}

// Izin kamera
export async function requestCameraPermission(): Promise<boolean> {
  try {
    const permission =
      await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      showPermissionDeniedAlert(
        'Izin Kamera Dibutuhkan',
        'Izinkan kamera untuk mengambil foto kondisi darurat.',
        permission.canAskAgain
      );
      return false;
    }

    return true;
  } catch (err) {
    console.warn('Camera permission error:', err);
    Alert.alert('Gagal', 'Tidak dapat memeriksa izin kamera.');
    return false;
  }
}

// Izin lokasi
export async function requestLocationPermission(): Promise<boolean> {
  try {
    const permission =
      await Location.requestForegroundPermissionsAsync();

    if (!permission.granted) {
      showPermissionDeniedAlert(
        'Izin Lokasi Dibutuhkan',
        'Izinkan lokasi untuk menemukan rumah sakit terdekat.',
        permission.canAskAgain
      );
      return false;
    }

    return true;
  } catch (err) {
    console.warn('Location permission error:', err);
    Alert.alert('Gagal', 'Tidak dapat memeriksa izin lokasi.');
    return false;
  }
}

// Izin galeri
export async function requestMediaPermission(): Promise<boolean> {
  try {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      showPermissionDeniedAlert(
        'Izin Galeri Dibutuhkan',
        'Izinkan galeri untuk memilih foto atau dokumen.',
        permission.canAskAgain
      );
      return false;
    }

    return true;
  } catch (err) {
    console.warn('Media permission error:', err);
    Alert.alert('Gagal', 'Tidak dapat memeriksa izin galeri.');
    return false;
  }
}
