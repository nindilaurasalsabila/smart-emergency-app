
import * as FileSystem from 'expo-file-system/legacy';

// Folder khusus untuk menyimpan file aplikasi
const EMERGENCY_FOLDER =
  `${FileSystem.documentDirectory}emergency-documents/`;

// Membuat folder jika belum tersedia
export async function initializeFileStorage(): Promise<void> {
  const folderInfo = await FileSystem.getInfoAsync(EMERGENCY_FOLDER);

  if (!folderInfo.exists) {
    await FileSystem.makeDirectoryAsync(EMERGENCY_FOLDER, {
      intermediates: true,
    });
  }
}

// Menyimpan dokumen atau media ke folder aplikasi
export async function saveLocalFile(
  sourceUri: string,
  fileName: string
): Promise<string> {
  await initializeFileStorage();

  const destinationUri = `${EMERGENCY_FOLDER}${fileName}`;

  await FileSystem.copyAsync({
    from: sourceUri,
    to: destinationUri,
  });

  return destinationUri;
}

// Mengambil daftar file yang tersimpan
export async function getLocalFiles(): Promise<string[]> {
  await initializeFileStorage();

  return await FileSystem.readDirectoryAsync(EMERGENCY_FOLDER);
}

// Menghapus file tertentu
export async function deleteLocalFile(fileName: string): Promise<void> {
  const fileUri = `${EMERGENCY_FOLDER}${fileName}`;

  await FileSystem.deleteAsync(fileUri, {
    idempotent: true,
  });
}

// Menghapus semua file dalam folder
export async function clearLocalFiles(): Promise<void> {
  await FileSystem.deleteAsync(EMERGENCY_FOLDER, {
    idempotent: true,
  });

  await initializeFileStorage();
}

const GEOCODE_CACHE_URI = `${EMERGENCY_FOLDER}hospital-geocode-cache.json`;
const SOS_QUEUE_URI = `${EMERGENCY_FOLDER}offline-sos-queue.json`;

export interface CachedHospitalCoordinate {
  id: string;
  latitude: number;
  longitude: number;
}

/**
 * Saves geocoded hospital coordinates to Scoped Storage for offline fallback.
 */
export async function saveHospitalCoordinatesCache(
  items: CachedHospitalCoordinate[]
): Promise<void> {
  await initializeFileStorage();
  await FileSystem.writeAsStringAsync(
    GEOCODE_CACHE_URI,
    JSON.stringify(items)
  );
}

/**
 * Loads cached hospital coordinates from Scoped Storage.
 */
export async function loadHospitalCoordinatesCache(): Promise<
  CachedHospitalCoordinate[]
> {
  try {
    await initializeFileStorage();
    const info = await FileSystem.getInfoAsync(GEOCODE_CACHE_URI);
    if (!info.exists) return [];

    const raw = await FileSystem.readAsStringAsync(GEOCODE_CACHE_URI);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Gagal membaca cache koordinat rumah sakit:', err);
    return [];
  }
}

/**
 * Persists pending offline SOS payloads to Scoped Storage.
 */
export async function saveOfflineSosQueue(
  queue: unknown[]
): Promise<void> {
  await initializeFileStorage();
  await FileSystem.writeAsStringAsync(
    SOS_QUEUE_URI,
    JSON.stringify(queue)
  );
}

/**
 * Loads pending offline SOS payloads from Scoped Storage.
 */
export async function loadOfflineSosQueue<T>(): Promise<T[]> {
  try {
    await initializeFileStorage();
    const info = await FileSystem.getInfoAsync(SOS_QUEUE_URI);
    if (!info.exists) return [];

    const raw = await FileSystem.readAsStringAsync(SOS_QUEUE_URI);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (err) {
    console.warn('Gagal membaca antrean SOS offline:', err);
    return [];
  }
}
