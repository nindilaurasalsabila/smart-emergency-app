import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import {
  saveToken,
  getToken,
  deleteToken,
  saveNIK,
  getNIK,
  deleteNIK,
  clearSecureStorage,
} from '../../services/secureStorage';
import {
  saveHospitalCoordinatesCache,
  loadHospitalCoordinatesCache,
  saveOfflineSosQueue,
  loadOfflineSosQueue,
} from '../../services/localFileStorage';

describe('secureStorage & localFileStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('saves, reads, and deletes token and NIK via SecureStore', async () => {
    await saveToken('abc-123');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'smart_health_token',
      'abc-123'
    );

    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('abc-123');
    await expect(getToken()).resolves.toBe('abc-123');

    await deleteToken();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      'smart_health_token'
    );

    await saveNIK('3578010101010001');
    await getNIK();
    await deleteNIK();
    await clearSecureStorage();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledTimes(5);
  });

  it('persists and loads hospital coordinate cache', async () => {
    const sample = [{ id: 'pas-001', latitude: -7.645, longitude: 112.907 }];
    await saveHospitalCoordinatesCache(sample);
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      expect.stringContaining('hospital-geocode-cache.json'),
      JSON.stringify(sample)
    );

    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: true });
    (FileSystem.readAsStringAsync as jest.Mock).mockResolvedValueOnce(
      JSON.stringify(sample)
    );
    await expect(loadHospitalCoordinatesCache()).resolves.toEqual(sample);
  });

  it('returns empty array when offline SOS cache contains invalid JSON', async () => {
    await saveOfflineSosQueue([{ id: 'sos-1' }]);
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: true });
    (FileSystem.readAsStringAsync as jest.Mock).mockResolvedValueOnce(
      '{invalid-json'
    );

    await expect(loadOfflineSosQueue()).resolves.toEqual([]);
  });
});
