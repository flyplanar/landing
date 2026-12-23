/**
 * The storyboard: one shot per moment of the page. The page binds them to its sections, and the
 * camera flies from one to the next as you scroll. Places come from the real map: at kilometre 428,
 * twenty degrees towards the nose, Mont Blanc stands in the middle of the window.
 */
import type { Camera } from './landscape.ts';
import type { GlobeView } from './globe.ts';
import { LOOKS, mixLooks, type Look } from './looks.ts';

export interface GlobeShot extends Omit<GlobeView, 'flights'> {
  /** How far above the middle of the globe a chosen flight is shown, degrees. */
  rise: number;
}

export interface Shot {
  camera: Camera;
  look: Look;
  globe: GlobeShot;
  /** How many of the logbook's flights have been flown. */
  flown: number;
  /** How visible they are, from 0 to 1. */
  drawn: number;
}

type Change = Partial<Omit<Camera, 'shift'>> & { shift?: readonly [number, number] };

interface Draft extends Change {
  look: Look;
  /** What changes on a screen held upright. */
  upright?: Change;
  /** How much lower the picture goes on the shortest phones, where words need its place. */
  sink?: number;
  globe?: Partial<GlobeShot>;
  uprightGlobe?: Partial<GlobeShot>;
  flown?: number;
  drawn?: number;
}

const SEAT: Camera = { along: 428, altitude: 11, yaw: 0, pitch: 0, roll: 0, fov: 40, shift: [0, 0] };
/** Under the horizon, waiting for the night. */
const BELOW: GlobeShot = { fade: 0, centre: [0, -2.7, 3.1], facing: { lat: 26, lon: 24 }, sun: [-0.82, 0.3, 0.42], grid: 0, rise: 0 };

const { dawn, morning, day, golden, dusk, night } = LOOKS;

const DRAFTS = {
  hero: { along: 428, yaw: 21, pitch: -3.1, fov: 26, look: { ...dawn, sun: [17, -0.4] } },
  through: { along: 429, yaw: 18, pitch: -3, fov: 42, look: { ...dawn, sun: [14, 0.5] } },
  prepare: { along: 430, yaw: 15, pitch: -4, fov: 42, look: morning },
  weather: { along: 431.5, yaw: 11, pitch: -5, fov: 42, look: mixLooks(morning, day, 0.5) },
  airplane: { along: 433, yaw: 6, pitch: -7, fov: 42, look: day },
  // The head turns to keep the lakes in sight, then lets them go for the mountains.
  towns: { along: 436, yaw: -7, pitch: -10, fov: 52, look: mixLooks(day, golden, 0.55), upright: { along: 437, yaw: 2, pitch: -13, fov: 60 } },
  valley: { along: 449, yaw: -9, pitch: -12, fov: 52, look: mixLooks(day, golden, 0.8), upright: { along: 447, yaw: -4, pitch: -16, fov: 62 } },
  alps: { along: 512, yaw: 14, pitch: -8, fov: 46, look: golden, upright: { pitch: -10 } },
  summits: { along: 562, yaw: 14, pitch: -5, fov: 44, look: golden, upright: { pitch: -8 } },
  plain: { along: 602, yaw: 7, pitch: -7, fov: 44, look: mixLooks(golden, dusk, 0.4) },
  // Leans the same way as the horizon on the screen of the phone beside it.
  cockpit: { along: 618, yaw: 14, pitch: -7, roll: 7, fov: 44, look: dusk },
  lock: { along: 640, yaw: 14, pitch: -5, fov: 44, look: mixLooks(dusk, night, 0.4) },
  landing: { along: 664, altitude: 9, yaw: 16, pitch: -9, fov: 46, look: night, upright: { yaw: 30 } },
  arrival: { along: 679, altitude: 7, yaw: 15, pitch: -8, fov: 46, look: night, upright: { yaw: 27 } },
  stars: { along: 684, altitude: 6.4, yaw: 15, pitch: 24, fov: 46, look: night },
  globe: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 1,
    globe: { fade: 1, centre: [0.98, 0, 3.8], facing: { lat: 38, lon: 14 }, sun: [-0.82, 0.3, 0.42], grid: 0.14 },
    upright: { shift: [0, -0.54] }, sink: 0.26,
    uprightGlobe: { centre: [0, 0, 4.2] },
  },
  logbook: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [0.98, 0, 3.7], facing: { lat: 24, lon: 36 }, sun: [-0.82, 0.3, 0.42], grid: 0.14 },
    upright: { shift: [0, -0.54] }, sink: 0.26,
    uprightGlobe: { centre: [0, 0, 4.1] },
  },
  next: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [1.06, 0, 3.7], facing: { lat: 24, lon: 60 }, sun: [-0.82, 0.3, 0.42], grid: 0.14 },
    upright: { shift: [0, -0.92] }, sink: 0.12,
    uprightGlobe: { centre: [0, 0, 3.5], rise: 26 },
  },
  own: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [1.05, -0.62, 3.2], facing: { lat: 24, lon: 24 }, sun: [0.85, 0.34, 0.36], grid: 0.12 },
    upright: { shift: [0, -0.75] },
    uprightGlobe: { centre: [0, 0, 3.4] },
  },
  fun: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [1.03, -0.72, 3.1], facing: { lat: 30, lon: 4 }, sun: [0.85, 0.34, 0.36], grid: 0.12 },
    upright: { shift: [0, -0.75] },
    uprightGlobe: { centre: [0, 0, 3.3] },
  },
  friends: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8,
    globe: { fade: 1, centre: [1, -0.84, 3], facing: { lat: 38, lon: -36 }, sun: [0.8, 0.36, 0.42], grid: 0.1 },
    upright: { shift: [0, -0.75] },
    uprightGlobe: { centre: [0, 0, 3.1] },
  },
  // The Earth alone: the flights fade, so that none of them crosses the words.
  trust: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8, drawn: 0,
    globe: { fade: 1, centre: [0, -1.35, 2.3], facing: { lat: 40, lon: 10 }, sun: [0.02, -0.22, 1], grid: 0 },
    uprightGlobe: { centre: [0, -1.4, 3] },
  },
  // The sun stays behind the Earth until the last words have settled above it.
  boarding: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8, drawn: 0,
    globe: { fade: 1, centre: [0, -1.18, 1.35], facing: { lat: 46, lon: 6 }, sun: [0.06, -0.19, 1], grid: 0 },
    uprightGlobe: { centre: [0, -1.24, 1.75] },
  },
  sunrise: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8, drawn: 0,
    globe: { fade: 1, centre: [0, -1.18, 1.35], facing: { lat: 46, lon: 10 }, sun: [0.07, -0.108, 1], grid: 0 },
    uprightGlobe: { centre: [0, -1.24, 1.75] },
  },
  // The Earth goes up with the end of the page, and the sun with it.
  risen: {
    along: 685, altitude: 6.2, yaw: 15, pitch: 30, fov: 46, look: night, flown: 8, drawn: 0, shift: [0, 0.36],
    globe: { fade: 1, centre: [0, -1.18, 1.35], facing: { lat: 46, lon: 14 }, sun: [0.075, -0.07, 1], grid: 0 },
    upright: { shift: [0, 0.72] },
    uprightGlobe: { centre: [0, -1.24, 1.75] },
  },
} satisfies Record<string, Draft>;

export type ShotName = keyof typeof DRAFTS;

/** Heights of a phone, pixels, between which the picture sinks. */
const TALL = 700;
const SHORT = 550;

export function shot(name: ShotName, screen: { width: number; height: number }): Shot {
  const { look, upright: change, sink = 0, globe, uprightGlobe, flown = 0, drawn = 1, ...framing }: Draft = DRAFTS[name];
  const upright = screen.height > screen.width;
  const camera = { ...SEAT, ...framing, ...(upright ? change : undefined) };
  const cramped = upright ? Math.min(1, Math.max(0, (TALL - screen.height) / (TALL - SHORT))) : 0;
  return {
    camera: { ...camera, shift: [camera.shift[0], camera.shift[1] - sink * cramped] },
    look,
    globe: { ...BELOW, ...globe, ...(upright ? uprightGlobe : undefined) },
    flown,
    drawn,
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
      rise: mix(a.globe.rise, b.globe.rise, t),
    },
    flown: mix(a.flown, b.flown, t),
    drawn: mix(a.drawn, b.drawn, t),
  };
}
