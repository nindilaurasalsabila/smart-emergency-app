import {
  calculateHaversineDistance,
  formatDistance,
} from '../../haversine';

describe('haversine spatial utilities', () => {
  it('returns 0 when both coordinates are identical', () => {
    const point = { latitude: -7.2575, longitude: 112.7521 };
    expect(calculateHaversineDistance(point, point)).toBe(0);
  });

  it('calculates realistic straight-line distance between Surabaya and Pasuruan', () => {
    const surabaya = { latitude: -7.2575, longitude: 112.7521 };
    const pasuruan = { latitude: -7.6453, longitude: 112.9075 };

    const distanceKm = calculateHaversineDistance(surabaya, pasuruan);
    expect(distanceKm).toBeGreaterThan(44);
    expect(distanceKm).toBeLessThan(48);
  });

  it('formats distances under 1 km in meters', () => {
    expect(formatDistance(0.456)).toBe('456 meter');
    expect(formatDistance(0.05)).toBe('50 meter');
  });

  it('formats distances >= 1 km with two decimal places', () => {
    expect(formatDistance(1)).toBe('1.00 km');
    expect(formatDistance(12.345)).toBe('12.35 km');
  });
});
