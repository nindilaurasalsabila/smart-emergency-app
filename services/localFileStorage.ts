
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
