/**
 * The storyboard: one shot per moment of the page. The page binds them to its sections, and the
 * camera flies from one to the next as you scroll. Places come from the real map: at kilometre 428,
 * twenty degrees towards the nose, Mont Blanc stands in the middle of the window.
 */
import type { Camera } from './landscape.ts';
import type { GlobeView } from './globe.ts';
import { LOOKS, mixLooks, type Look } from './looks.ts';

export type GlobeShot = Omit<GlobeView, 'routes' | 'flown'>;

export interface Shot {
  camera: Camera;
  look: Look;
  globe: GlobeShot;
  /** How many of the logbook's flights are drawn. */
  flown: number;
}

type Change = Partial<Omit<Camera, 'shift'>> & { shift?: readonly [number, number] };

interface Draft extends Change {
  look: Look;
  /** What changes on a screen held upright. */
  upright?: Change;
  globe?: Partial<GlobeShot>;
  uprightGlobe?: Partial<GlobeShot>;
  flown?: number;
}

const SEAT: Camera = { along: 428, altitude: 11, yaw: 0, pitch: 0, roll: 0, fov: 40, shift: [0, 0] };
/** Under the horizon, waiting for the night. */
const BELOW: GlobeShot = { fade: 0, centre: [0, -2.7, 3.1], facing: { lat: 26, lon: 24 }, sun: [-0.82, 0.3, 0.42], grid: 0 };

const { dawn, morning, day, golden, dusk, night } = LOOKS;

const DRAFTS = {
  hero: { along: 428, yaw: 21, pitch: -1.7, fov: 25, look: { ...dawn, sun: [17, -0.4] } },
  through: { along: 430, yaw: 18, pitch: -3, fov: 42, look: { ...dawn, sun: [14, 0.5] } },
  prepare: { along: 433, yaw: 15, pitch: -4, fov: 42, look: morning },
  weather: { along: 436, yaw: 12, pitch: -5, fov: 42, look: mixLooks(morning, day, 0.5) },
  airplane: { along: 440, yaw: 8, pitch: -7, fov: 42, look: day },
  towns: { along: 445, yaw: 3, pitch: -12, fov: 50, look: mixLooks(day, golden, 0.7) },
  alps: { along: 512, yaw: 14, pitch: -10, fov: 46, look: golden },
  summits: { along: 562, yaw: 14, pitch: -8, fov: 44, look: golden },
  plain: { along: 602, yaw: 7, pitch: -7, fov: 44, look: mixLooks(golden, dusk, 0.4) },
  cockpit: { along: 618, yaw: 14, pitch: -7, roll: -7, fov: 44, look: dusk },
  lock: { along: 640, yaw: 14, pitch: -5, fov: 44, look: mixLooks(dusk, night, 0.4) },
  landing: { along: 664, altitude: 9, yaw: 16, pitch: -9, fov: 46, look: night },
  arrival: { along: 679, altitude: 7, yaw: 15, pitch: -8, fov: 46, look: night },
  stars: { along: 684, altitude: 6.4, yaw: 15, pitch: 24, fov: 46, look: night },
  globe: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night,
    globe: { fade: 1, centre: [0.74, 0, 3.6], facing: { lat: 38, lon: 14 }, sun: [-0.82, 0.3, 0.42], grid: 0.14 },
    uprightGlobe: { centre: [0, -0.62, 4.6] },
  },
  logbook: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [0.74, 0, 3.4], facing: { lat: 24, lon: 36 }, sun: [-0.82, 0.3, 0.42], grid: 0.14 },
    uprightGlobe: { centre: [0, -0.62, 4.4] },
  },
  next: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [0.76, 0, 3.4], facing: { lat: 24, lon: 60 }, sun: [-0.82, 0.3, 0.42], grid: 0.14 },
    uprightGlobe: { centre: [0, -0.86, 4.2] },
  },
  fun: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [-0.2, -0.95, 2.9], facing: { lat: 30, lon: 10 }, sun: [-0.82, 0.4, 0.42], grid: 0.12 },
    uprightGlobe: { centre: [0, -1.1, 3.6] },
  },
  friends: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [0.3, -1, 2.7], facing: { lat: 38, lon: -36 }, sun: [-0.7, 0.45, 0.55], grid: 0.1 },
    uprightGlobe: { centre: [0, -1.1, 3.4] },
  },
  trust: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 0,
    globe: { fade: 1, centre: [0, -1.35, 2.3], facing: { lat: 40, lon: 10 }, sun: [-0.3, -0.2, 0.93], grid: 0 },
    uprightGlobe: { centre: [0, -1.4, 3] },
  },
  boarding: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 0,
    globe: { fade: 1, centre: [0, -1.18, 1.35], facing: { lat: 46, lon: 8 }, sun: [0.02, 0.02, 1], grid: 0 },
    uprightGlobe: { centre: [0, -1.24, 1.75] },
  },
} satisfies Record<string, Draft>;

export type ShotName = keyof typeof DRAFTS;

export function shot(name: ShotName, upright: boolean): Shot {
  const { look, upright: change, globe, uprightGlobe, flown = 0, ...camera }: Draft = DRAFTS[name];
  return {
    camera: { ...SEAT, ...camera, ...(upright ? change : undefined) },
    look,
    globe: { ...BELOW, ...globe, ...(upright ? uprightGlobe : undefined) },
    flown,
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function mixShots(a: Shot, b: Shot, t: number): Shot {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const at = (key: 'along' | 'altitude' | 'yaw' | 'pitch' | 'roll' | 'fov') => mix(a.camera[key], b.camera[key], t);
  const list = (x: readonly number[], y: readonly number[]) => x.map((v, i) => mix(v, y[i]!, t));
  return {
    camera: {
      along: at('along'), altitude: at('altitude'), yaw: at('yaw'), pitch: at('pitch'), roll: at('roll'), fov: at('fov'),
      shift: list(a.camera.shift, b.camera.shift) as [number, number],
    },
    look: mixLooks(a.look, b.look, t),
    globe: {
      fade: mix(a.globe.fade, b.globe.fade, t),
      centre: list(a.globe.centre, b.globe.centre) as [number, number, number],
      facing: { lat: mix(a.globe.facing.lat, b.globe.facing.lat, t), lon: mix(a.globe.facing.lon, b.globe.facing.lon, t) },
      sun: list(a.globe.sun, b.globe.sun) as [number, number, number],
      grid: mix(a.globe.grid, b.globe.grid, t),
    },
    flown: mix(a.flown, b.flown, t),
  };
}
