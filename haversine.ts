export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371;

export function calculateHaversineDistance(
  pointA: Coordinates,
  pointB: Coordinates
): number {
  const toRadians = (degrees: number): number =>
    (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(
    pointB.latitude - pointA.latitude
  );

  const longitudeDifference = toRadians(
    pointB.longitude - pointA.longitude
  );

  const latitudeA = toRadians(pointA.latitude);
  const latitudeB = toRadians(pointB.latitude);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(latitudeA) *
      Math.cos(latitudeB) *
      Math.sin(longitudeDifference / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} meter`;
  }

  return `${distanceKm.toFixed(2)} km`;
}
