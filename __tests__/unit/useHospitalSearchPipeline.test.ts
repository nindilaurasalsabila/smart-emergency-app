import { act, renderHook } from '@testing-library/react-native';
import useHospitalSearchPipeline from '../../hooks/useHospitalSearchPipeline';
import type { Hospital } from '../../data/hospitals';

const mockHospitals: Hospital[] = [
  {
    id: 'h-1',
    name: 'RSUD dr. Soetomo',
    address: 'Jl. Mayjen Prof. Dr. Moestopo No. 6-8',
    city: 'Surabaya',
  },
  {
    id: 'h-2',
    name: 'RSUD Bangil',
    address: 'Jl. Raya Raci - Bangil',
    city: 'Pasuruan',
  },
  {
    id: 'h-3',
    name: 'RSUD dr. Saiful Anwar',
    address: 'Jl. Jaksa Agung Suprapto No. 2',
    city: 'Malang',
  },
];

describe('useHospitalSearchPipeline', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('filters hospitals by search query after debounce and delay', async () => {
    const { result, unmount } = await renderHook(() =>
      useHospitalSearchPipeline(mockHospitals)
    );

    await act(async () => {
      result.current.setSearchQuery('Bangil');
    });

    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(result.current.filteredHospitals).toHaveLength(1);
    expect(result.current.filteredHospitals[0].id).toBe('h-2');
    await unmount();
  });

  it('filters by city and resets filters cleanly', async () => {
    const { result, unmount } = await renderHook(() =>
      useHospitalSearchPipeline(mockHospitals)
    );

    await act(async () => {
      result.current.setCityFilter('Malang');
      jest.advanceTimersByTime(400);
    });

    expect(result.current.filteredHospitals).toHaveLength(1);
    expect(result.current.filteredHospitals[0].city).toBe('Malang');

    await act(async () => {
      result.current.resetFilters();
      jest.advanceTimersByTime(400);
    });

    expect(result.current.searchQuery).toBe('');
    expect(result.current.cityFilter).toBe('Semua');
    expect(result.current.filteredHospitals).toHaveLength(3);
    await unmount();
  });
});
