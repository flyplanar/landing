/**
 * Spherical-earth geodesy, the same formulas as `packages/shared/src/geo.ts` in the Planar app, so
 * that a flight has the same length on this page and on the phone.
 */
export const EARTH_RADIUS_M = 6_371_008.8;
const DEG = Math.PI / 180;

export interface LatLon {
  lat: number;
  lon: number;
}

/** Great-circle distance in metres (haversine). */
export function distanceM(a: LatLon, b: LatLon): number {
  const dLat = (b.lat - a.lat) * DEG;
  const dLon = (b.lon - a.lon) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, degrees in [0, 360). */
export function initialBearingDeg(a: LatLon, b: LatLon): number {
  const lat1 = a.lat * DEG;
  const lat2 = b.lat * DEG;
  const dLon = (b.lon - a.lon) * DEG;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (Math.atan2(y, x) / DEG + 360) % 360;
}

/** Point at fraction f of the great circle from a to b. */
export function interpolateGreatCircle(a: LatLon, b: LatLon, f: number): LatLon {
  const angle = distanceM(a, b) / EARTH_RADIUS_M;
  if (angle === 0) return { lat: a.lat, lon: a.lon };
  const lat1 = a.lat * DEG;
  const lon1 = a.lon * DEG;
  const lat2 = b.lat * DEG;
  const lon2 = b.lon * DEG;
  const p = Math.sin((1 - f) * angle) / Math.sin(angle);
  const q = Math.sin(f * angle) / Math.sin(angle);
  const x = p * Math.cos(lat1) * Math.cos(lon1) + q * Math.cos(lat2) * Math.cos(lon2);
  const y = p * Math.cos(lat1) * Math.sin(lon1) + q * Math.cos(lat2) * Math.sin(lon2);
  const z = p * Math.sin(lat1) + q * Math.sin(lat2);
  return { lat: Math.atan2(z, Math.hypot(x, y)) / DEG, lon: Math.atan2(y, x) / DEG };
}

/** Point reached from `p` after `distance` metres on initial bearing `bearingDeg` (great circle). */
export function destinationPoint(p: LatLon, bearingDeg: number, distance: number): LatLon {
  const angle = distance / EARTH_RADIUS_M;
  const bearing = bearingDeg * DEG;
  const lat1 = p.lat * DEG;
  const lon1 = p.lon * DEG;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angle) + Math.cos(lat1) * Math.sin(angle) * Math.cos(bearing));
  const lon2 = lon1 + Math.atan2(Math.sin(bearing) * Math.sin(angle) * Math.cos(lat1), Math.cos(angle) - Math.sin(lat1) * Math.sin(lat2));
  return { lat: lat2 / DEG, lon: ((lon2 / DEG + 540) % 360) - 180 };
}
