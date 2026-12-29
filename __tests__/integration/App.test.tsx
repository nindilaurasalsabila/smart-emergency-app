import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import App from '../../App';

describe('App integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
  });

  it('renders header, SOS button, and handles location permission denial error state', async () => {
    (
      Location.requestForegroundPermissionsAsync as jest.Mock
    ).mockResolvedValueOnce({
      status: 'denied',
      granted: false,
      canAskAgain: true,
    });

    const { getByText, unmount } = await render(<App />);

    expect(getByText('SMART HEALTH')).toBeTruthy();
    expect(getByText('GPS nonaktif')).toBeTruthy();

    await fireEvent.press(getByText('Aktifkan lokasi'));

    await waitFor(() => {
      expect(getByText('Izin lokasi tidak diberikan.')).toBeTruthy();
    });

    await unmount();
  });

  it('shows offline banner when network is disconnected and queues SOS on press', async () => {
    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
      isConnected: false,
      isInternetReachable: false,
      type: 'none',
    });

    const { getByText, getByRole, unmount } = await render(<App />);

    await waitFor(() => {
      expect(getByText(/Koneksi Internet Terputus/)).toBeTruthy();
    });

    await fireEvent.press(
      getByRole('button', { name: 'Tombol Darurat SOS' })
    );

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Mode Offline',
        expect.stringContaining('antrean lokal')
      );
    });

    await unmount();
  });

  it('validates empty secure storage inputs before saving', async () => {
    const { getByText, unmount } = await render(<App />);

    await fireEvent.press(getByText('Simpan Data'));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Data belum lengkap',
      'Isi token dan NIK terlebih dahulu.'
    );

    await unmount();
  });
});
