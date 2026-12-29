import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import EmergencyMapView from '../../components/EmergencyMapView';
import * as localFileStorage from '../../services/localFileStorage';
import type { Hospital } from '../../data/hospitals';

const sampleHospitals: Hospital[] = [
  {
    id: 'sby-1',
    name: 'RSUD dr. Soetomo',
    address: 'Jl. Mayjen Prof. Dr. Moestopo, Surabaya',
    city: 'Surabaya',
  },
  {
    id: 'mlg-1',
    name: 'RSUD dr. Saiful Anwar',
    address: 'Jl. Jaksa Agung Suprapto, Malang',
    city: 'Malang',
  },
];

const mockLocation = {
  coords: {
    latitude: -7.2575,
    longitude: 112.7521,
    altitude: 0,
    accuracy: 10,
    altitudeAccuracy: 10,
    heading: 0,
    speed: 0,
  },
  timestamp: 1700000000000,
} as Location.LocationObject;

describe('EmergencyMapView integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading skeleton when loading prop is true', async () => {
    const { queryByText, unmount } = await render(
      <EmergencyMapView location={null} hospitals={sampleHospitals} loading />
    );

    expect(queryByText('Lokasi belum tersedia')).toBeNull();
    await unmount();
  });

  it('renders empty state when location is null and not loading', async () => {
    const { getByText, unmount } = await render(
      <EmergencyMapView location={null} hospitals={sampleHospitals} />
    );

    expect(getByText('Lokasi belum tersedia')).toBeTruthy();
    await unmount();
  });

  it('loads cached coordinates in offline mode and filters by city', async () => {
    jest
      .spyOn(localFileStorage, 'loadHospitalCoordinatesCache')
      .mockResolvedValueOnce([
        { id: 'sby-1', latitude: -7.268, longitude: 112.758 },
        { id: 'mlg-1', latitude: -7.972, longitude: 112.631 },
      ]);

    const { getAllByText, getByText, queryByText, unmount } = await render(
      <EmergencyMapView
        location={mockLocation}
        hospitals={sampleHospitals}
        isOffline
      />
    );

    await waitFor(() => {
      expect(
        getByText('Mode Offline: menampilkan 2 lokasi dari cache lokal.')
      ).toBeTruthy();
      expect(getByText('RSUD dr. Soetomo')).toBeTruthy();
      expect(getByText('RSUD dr. Saiful Anwar')).toBeTruthy();
    });

    await act(async () => {
      await fireEvent.press(getAllByText('Malang')[0]);
    });

    await waitFor(() => {
      expect(getByText('RSUD dr. Saiful Anwar')).toBeTruthy();
      expect(queryByText('RSUD dr. Soetomo')).toBeNull();
    });
    await unmount();
  });
});
