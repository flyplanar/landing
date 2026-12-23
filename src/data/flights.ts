/** Flights drawn on the globe, and what the app says about them, with the app's own formulas. */
import { distanceM, type LatLon } from '../lib/geo.ts';
import type { Destination } from '../i18n/copy.ts';

export const AIRPORTS = {
  NCE: { lat: 43.6584, lon: 7.21587 },
  CDG: { lat: 49.00896, lon: 2.554117 },
  HND: { lat: 35.549678, lon: 139.786958 },
  JFK: { lat: 40.639447, lon: -73.779317 },
  DOH: { lat: 25.273056, lon: 51.608056 },
  DPS: { lat: -8.7482, lon: 115.1672 },
  GRU: { lat: -23.4356, lon: -46.4731 },
  CPT: { lat: -33.9648, lon: 18.6017 },
  KEF: { lat: 63.985, lon: -22.6056 },
  RUN: { lat: -20.8871, lon: 55.5103 },
} satisfies Record<string, LatLon>;

export type Airport = keyof typeof AIRPORTS;

export const LOGBOOK: readonly (readonly [Airport, Airport])[] = [
  ['CDG', 'NCE'], ['CDG', 'JFK'], ['NCE', 'DOH'], ['DOH', 'DPS'], ['CDG', 'HND'], ['CDG', 'CPT'], ['JFK', 'GRU'], ['KEF', 'CDG'],
];

export const DESTINATIONS: readonly Destination[] = ['HND', 'JFK', 'KEF', 'RUN', 'GRU', 'CPT', 'DPS'];

export const EARTH_LAP_KM = 40_075.017;
export const MOON_KM = 384_400;

export const flightKm = ([from, to]: readonly [Airport, Airport]): number => distanceM(AIRPORTS[from], AIRPORTS[to]) / 1000;

const LIGHT = 299_792_458;
const GRAVITY = 9.80665;

/**
 * How much more than people on the ground you age during a flight, in nanoseconds: altitude speeds
 * clocks up, speed slows them down. Same approximation and same simulated flight as the app
 * (packages/stats/src/fun.ts and packages/flight-engine/src/simulate.ts).
 */
export function extraNanoseconds(km: number): number {
  const [cruise, takeoff, top, climb, descent] = [240, 80, 11_000, 11, 9];
  const slope = (takeoff + cruise) / 2;
  const peak = Math.min(top, (km * 1000) / (slope / climb + slope / descent));
  const level = Math.max(0, km * 1000 - peak * (slope / climb + slope / descent)) / cruise;
  const sloping = peak / climb + peak / descent;
  // Over a steady climb or descent: the mean height is half the peak, and the mean of v² follows.
  const meanSquare = (takeoff * takeoff + takeoff * cruise + cruise * cruise) / 3;
  const gravity = GRAVITY * peak * (level + sloping / 2);
  const velocity = (cruise * cruise * level + meanSquare * sloping) / 2;
  return ((gravity - velocity) / (LIGHT * LIGHT)) * 1e9;
}
