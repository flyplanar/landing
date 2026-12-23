/** The light of each moment of the flight. Colours are what the screen shows, from 0 to 1. */
export type Vec3 = [number, number, number];

export interface Look {
  /** Horizon, low, high, zenith. */
  sky: [Vec3, Vec3, Vec3, Vec3];
  /** Azimuth from the middle of the window towards the nose, and elevation, in degrees. */
  sun: [number, number];
  sunColour: Vec3;
  glow: number;
  disc: number;
  light: Vec3;
  strength: number;
  /** At dusk the light leaves the valleys first: it only reaches what is higher than this (km). */
  litAbove: number;
  shade: Vec3;
  /** Haze per kilometre, height of the hazy layer (km), mist in the valleys. */
  haze: number;
  hazeTop: number;
  mist: number;
  cover: number;
  cloudBase: number;
  cloudTop: number;
  softness: number;
  cloudLight: Vec3;
  cloudShade: Vec3;
  /** Ground colours: how much of the satellite picture, brightness, snow line (km), snow. */
  colour: number;
  brightness: number;
  snowLine: number;
  snow: number;
  night: number;
  stars: number;
  /** How grey the ground is: without light there is no colour. */
  grey: number;
}

export function hex(colour: string): Vec3 {
  const n = parseInt(colour.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const sky = (horizon: string, low: string, high: string, zenith: string): Look['sky'] => [hex(horizon), hex(low), hex(high), hex(zenith)];

export const LOOKS = {
  /** The onboarding's first page: the sun comes up in the middle of the window. */
  dawn: {
    sky: sky('#FFB765', '#FF7A62', '#A8467E', '#3A2A66'),
    sun: [12, -0.9], sunColour: hex('#FFCE84'), glow: 1, disc: 1,
    light: hex('#FF9E6B'), strength: 1.7, litAbove: -1, shade: hex('#4B3A72'),
    haze: 0.0026, hazeTop: 1.7, mist: 0.6,
    cover: 0.66, cloudBase: 1, cloudTop: 4.1, softness: 0.16,
    cloudLight: hex('#FFBE94'), cloudShade: hex('#6B3F7E'),
    colour: 0.3, brightness: 1.0, snowLine: 1.7, snow: 1, night: 0, stars: 0.12, grey: 0.85,
  },
  /** The sun is up, still low, and warms the top of the clouds. */
  morning: {
    sky: sky('#FFDDB0', '#C3D3EA', '#5F9FE0', '#1F5FBE'),
    sun: [34, 9], sunColour: hex('#FFE0AE'), glow: 0.75, disc: 1,
    light: hex('#FFDDB4'), strength: 1.6, litAbove: -1, shade: hex('#5D73AE'),
    haze: 0.003, hazeTop: 1.6, mist: 0.35,
    cover: 0.6, cloudBase: 1.1, cloudTop: 3.7, softness: 0.16,
    cloudLight: hex('#FFF1DE'), cloudShade: hex('#8E9CC6'),
    colour: 0.34, brightness: 1.1, snowLine: 1.7, snow: 1, night: 0, stars: 0, grey: 0.2,
  },
  day: {
    sky: sky('#CFE9F7', '#7CC4EE', '#2F86D6', '#0B4FC4'),
    sun: [62, 38], sunColour: hex('#FFF3D6'), glow: 0.55, disc: 1,
    light: hex('#FFF1DC'), strength: 1.5, litAbove: -1, shade: hex('#5F83BE'),
    haze: 0.0034, hazeTop: 1.6, mist: 0.12,
    cover: 0.42, cloudBase: 1.5, cloudTop: 3.9, softness: 0.16,
    cloudLight: hex('#FFFFFF'), cloudShade: hex('#9DB6DA'),
    colour: 0.35, brightness: 1.15, snowLine: 1.75, snow: 1, night: 0, stars: 0, grey: 0,
  },
  golden: {
    sky: sky('#F3CDA6', '#BFC3DC', '#5F93D2', '#2456A8'),
    sun: [128, 12], sunColour: hex('#FFD9A0'), glow: 0.4, disc: 0,
    light: hex('#FFC487'), strength: 1.9, litAbove: -1, shade: hex('#4C5F9E'),
    haze: 0.0046, hazeTop: 1.5, mist: 0.34,
    cover: 0, cloudBase: 1.4, cloudTop: 3.6, softness: 0.3,
    cloudLight: hex('#FFE7C8'), cloudShade: hex('#8C95BE'),
    colour: 0.35, brightness: 1.05, snowLine: 1.4, snow: 1, night: 0, stars: 0, grey: 0,
  },
  /** Sun set behind the aircraft: pink summits under the shadow of the Earth. */
  dusk: {
    sky: sky('#7C6BA6', '#E08AA0', '#8E6FB4', '#2A2F6E'),
    sun: [122, 5], sunColour: hex('#FF9F8A'), glow: 0.3, disc: 0,
    light: hex('#FF9A74'), strength: 1.9, litAbove: 1.7, shade: hex('#3D4A92'),
    haze: 0.0044, hazeTop: 1.5, mist: 0.55,
    cover: 0, cloudBase: 1.4, cloudTop: 3.4, softness: 0.3,
    cloudLight: hex('#FFB9A8'), cloudShade: hex('#5E5796'),
    colour: 0.3, brightness: 1.0, snowLine: 1.7, snow: 1, night: 0.25, stars: 0.1, grey: 0.5,
  },
  night: {
    sky: sky('#2A3F74', '#16264F', '#0B1838', '#050A1C'),
    sun: [-28, 24], sunColour: hex('#9FB8E8'), glow: 0.1, disc: 0,
    light: hex('#3E5C9C'), strength: 1.7, litAbove: -1, shade: hex('#0E1A3A'),
    haze: 0.0022, hazeTop: 1.4, mist: 0.1,
    cover: 0, cloudBase: 1.2, cloudTop: 3, softness: 0.3,
    cloudLight: hex('#4A639C'), cloudShade: hex('#141F42'),
    colour: 0.2, brightness: 0.9, snowLine: 1.7, snow: 0.9, night: 1, stars: 1, grey: 1,
  },
} satisfies Record<string, Look>;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Halfway between two lights. Every field is a number or a list of numbers. */
export function mixLooks(a: Look, b: Look, t: number): Look {
  if (t <= 0 || a === b) return a;
  if (t >= 1) return b;
  const blend = (x: unknown, y: unknown): unknown =>
    typeof x === 'number' ? mix(x, y as number, t) : (x as unknown[]).map((v, i) => blend(v, (y as unknown[])[i]));
  return Object.fromEntries(Object.entries(a).map(([key, value]) => [key, blend(value, b[key as keyof Look])])) as unknown as Look;
}
