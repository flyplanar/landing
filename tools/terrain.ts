/**
 * Bakes what is seen from the left window between Paris and Nice.
 *
 * The world is unrolled along the great circle: x is the distance flown (km), y the distance to the
 * left of the aircraft (km). Three bands, from the sharpest near the track to the coarsest behind it.
 * Each band has four maps:
 *   relief   heights, 8 bits, h = 4810 m × v² (finer steps near the ground)
 *   slopes   the two slopes of the ground, one above the other, for the light
 *   ground   colours seen from space
 *   surface  red: lights at night, green: water
 *
 *   node tools/terrain.ts [close|near|far]
 *
 * Relief: AWS Terrain Tiles (the app uses the same). Picture: Sentinel-2 cloudless 2016 by EOX,
 * CC BY 4.0. Night: NASA Black Marble. Attributions are in the page footer.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { destinationPoint, distanceM, initialBearingDeg, interpolateGreatCircle, type LatLon } from '../src/lib/geo.ts';
import { mosaic, type TileSource } from './tiles.ts';

const OUT = join(import.meta.dirname, '..', 'src', 'assets', 'terrain');
const CDG: LatLon = { lat: 49.009722, lon: 2.547778 };
const NCE: LatLon = { lat: 43.658411, lon: 7.215872 };
const ROUTE_KM = distanceM(CDG, NCE) / 1000;

const relief = (zoom: number): TileSource => ({ name: 'terrarium', zoom, url: (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png` });
const picture = (zoom: number): TileSource => ({ name: 'sentinel2-2016', zoom, url: (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg` });
const lights: TileSource = {
  name: 'black-marble', zoom: 8,
  url: (z, x, y) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/${z}/${y}/${x}.png`,
};

/** From (distance flown, distance to the left) to a place on Earth. */
function placeAt(alongKm: number, leftKm: number): LatLon {
  const f = alongKm / ROUTE_KM;
  const on = interpolateGreatCircle(CDG, NCE, f);
  const ahead = interpolateGreatCircle(CDG, NCE, f + 1e-4);
  return destinationPoint(on, initialBearingDeg(on, ahead) - 90, leftKm * 1000);
}

interface Band {
  name: string;
  along: [number, number];
  left: [number, number];
  /** Kilometres per pixel of each map. */
  reliefKm: number;
  slopesKm: number;
  groundKm: number;
  zoom: number;
  photoZoom: number;
}

const BANDS: Band[] = [
  { name: 'close', along: [424, 712], left: [5, 45], reliefKm: 0.15, slopesKm: 0.08, groundKm: 0.2, zoom: 11, photoZoom: 10 },
  { name: 'near', along: [300, 800], left: [10, 112], reliefKm: 0.3, slopesKm: 0.16, groundKm: 0.25, zoom: 10, photoZoom: 10 },
  { name: 'far', along: [140, 960], left: [108, 372], reliefKm: 0.9, slopesKm: 0.45, groundKm: 0.7, zoom: 8, photoZoom: 8 },
];

const SUMMIT_M = 4810;
/** Steepest slope kept in the slopes map (rise over run). */
const MAX_SLOPE = 1.1;

type Mosaic = Awaited<ReturnType<typeof mosaic>>;

/** Pixel positions in a mosaic for any (along, left), interpolated on a 4 km lattice: the projection is smooth. */
function lattice(band: Band, image: Mosaic) {
  const cell = 4;
  const columns = Math.ceil((band.along[1] - band.along[0]) / cell) + 3;
  const rows = Math.ceil((band.left[1] - band.left[0]) / cell) + 3;
  const xs = new Float64Array(columns * rows);
  const ys = new Float64Array(columns * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const [x, y] = image.at(placeAt(band.along[0] + (c - 1) * cell, band.left[0] + (r - 1) * cell));
      xs[r * columns + c] = x;
      ys[r * columns + c] = y;
    }
  }
  const out: [number, number] = [0, 0];
  return (along: number, left: number): [number, number] => {
    const u = (along - band.along[0]) / cell + 1;
    const v = (left - band.left[0]) / cell + 1;
    const c = Math.min(columns - 2, Math.floor(u));
    const r = Math.min(rows - 2, Math.floor(v));
    const fu = u - c;
    const fv = v - r;
    const i = r * columns + c;
    const a = (1 - fu) * (1 - fv), b = fu * (1 - fv), d = (1 - fu) * fv, e = fu * fv;
    out[0] = xs[i]! * a + xs[i + 1]! * b + xs[i + columns]! * d + xs[i + columns + 1]! * e;
    out[1] = ys[i]! * a + ys[i + 1]! * b + ys[i + columns]! * d + ys[i + columns + 1]! * e;
    return out;
  };
}

/** Bilinear sample of any per-pixel reading of a mosaic. */
function smooth(read: (x: number, y: number) => number, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  return (read(x0, y0) * (1 - fx) + read(x0 + 1, y0) * fx) * (1 - fy) + (read(x0, y0 + 1) * (1 - fx) + read(x0 + 1, y0 + 1) * fx) * fy;
}

/** Drops patches of water smaller than `smallest` cells: rice fields and river bends are noise from up there. */
function keepLargeWater(water: Uint8Array, width: number, height: number, smallest: number): void {
  const seen = new Uint8Array(water.length);
  for (let start = 0; start < water.length; start++) {
    if (!water[start] || seen[start]) continue;
    const patch = [start];
    seen[start] = 1;
    for (let i = 0; i < patch.length; i++) {
      const cell = patch[i]!;
      const x = cell % width;
      const y = (cell - x) / width;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const next = ny * width + nx;
        if (water[next] && !seen[next]) {
          seen[next] = 1;
          patch.push(next);
        }
      }
    }
    if (patch.length < smallest) for (const cell of patch) water[cell] = 0;
  }
}

for (const band of BANDS.filter((b) => !process.argv[2] || b.name === process.argv[2])) {
  const started = performance.now();
  const outline: LatLon[] = [];
  for (let i = 0; i <= 20; i++) {
    const s = band.along[0] + ((band.along[1] - band.along[0]) * i) / 20;
    const d = band.left[0] + ((band.left[1] - band.left[0]) * i) / 20;
    outline.push(placeAt(s, band.left[0]), placeAt(s, band.left[1]), placeAt(band.along[0], d), placeAt(band.along[1], d));
  }
  const [dem, photo, night] = await Promise.all([mosaic(relief(band.zoom), outline), mosaic(picture(band.photoZoom), outline), mosaic(lights, outline)]);
  const inDem = lattice(band, dem);
  const inPhoto = lattice(band, photo);
  const inNight = lattice(band, night);
  const elevation = (x: number, y: number) => {
    const i = (y * dem.width + x) * 3;
    return dem.rgb[i]! * 256 + dem.rgb[i + 1]! + dem.rgb[i + 2]! / 256 - 32768;
  };
  const heightAt = (along: number, left: number) => {
    const [x, y] = inDem(along, left);
    return smooth(elevation, x, y);
  };
  const size = (km: number) => ({
    width: Math.round((band.along[1] - band.along[0]) / km),
    height: Math.round((band.left[1] - band.left[0]) / km),
  });

  // Heights, lights and water share one grid.
  const grid = size(band.reliefKm);
  const cells = grid.width * grid.height;
  const heights = new Uint8Array(cells);
  const water = new Uint8Array(cells);
  const glow = new Uint8Array(cells);
  for (let row = 0; row < grid.height; row++) {
    for (let column = 0; column < grid.width; column++) {
      let sum = 0, top = -Infinity, low = Infinity, light = 0, red = 0, blue = 0;
      for (let k = 0; k < 9; k++) {
        const along = band.along[0] + (column + ((k % 3) + 0.5) / 3) * band.reliefKm;
        const left = band.left[0] + (row + (Math.floor(k / 3) + 0.5) / 3) * band.reliefKm;
        const h = heightAt(along, left);
        sum += h;
        top = Math.max(top, h);
        low = Math.min(low, h);
        const [nx, ny] = inNight(along, left);
        light += smooth((x, y) => {
          const i = (y * night.width + x) * 3;
          // The blue haze of the picture is not light: keep what is warm and bright.
          return Math.max(0, night.rgb[i]! * 1.1 - night.rgb[i + 2]! * 0.45 - 12);
        }, nx, ny);
        const [px, py] = inPhoto(along, left);
        const i = (Math.round(py) * photo.width + Math.round(px)) * 3;
        red += photo.rgb[i]!;
        blue += photo.rgb[i + 2]!;
      }
      const index = row * grid.width + column;
      // Summits matter more than averages: lean towards the highest sample.
      const h = Math.max(0, sum / 9 + (top - sum / 9) * 0.5);
      heights[index] = Math.round(Math.sqrt(Math.min(1, h / SUMMIT_M)) * 255);
      glow[index] = Math.min(255, Math.round((light / 9) * 1.35));
      const flat = top - low < 1.5;
      water[index] = top <= 0.5 || (flat && blue > red + 60 && red / 9 < 62) ? 255 : 0;
    }
  }
  keepLargeWater(water, grid.width, grid.height, Math.round(9 / band.reliefKm ** 2));
  const surface = new Uint8Array(cells * 3);
  for (let i = 0; i < cells; i++) {
    surface[i * 3] = glow[i]!;
    surface[i * 3 + 1] = water[i]!;
  }

  const slopeSize = size(band.slopesKm);
  const slopes = new Uint8Array(slopeSize.width * slopeSize.height * 2);
  const run = band.slopesKm * 1000;
  const half = band.slopesKm / 2;
  const encode = (slope: number) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, slope / MAX_SLOPE)));
  for (let row = 0; row < slopeSize.height; row++) {
    for (let column = 0; column < slopeSize.width; column++) {
      const along = band.along[0] + (column + 0.5) * band.slopesKm;
      const left = band.left[0] + (row + 0.5) * band.slopesKm;
      slopes[row * slopeSize.width + column] = encode((heightAt(along + half, left) - heightAt(along - half, left)) / run);
      slopes[(slopeSize.height + row) * slopeSize.width + column] = encode((heightAt(along, left + half) - heightAt(along, left - half)) / run);
    }
  }

  const groundSize = size(band.groundKm);
  const ground = new Uint8Array(groundSize.width * groundSize.height * 3);
  for (let row = 0; row < groundSize.height; row++) {
    for (let column = 0; column < groundSize.width; column++) {
      const sums = [0, 0, 0];
      for (let k = 0; k < 9; k++) {
        const [x, y] = inPhoto(band.along[0] + (column + ((k % 3) + 0.5) / 3) * band.groundKm, band.left[0] + (row + (Math.floor(k / 3) + 0.5) / 3) * band.groundKm);
        const i = (Math.round(y) * photo.width + Math.round(x)) * 3;
        for (let channel = 0; channel < 3; channel++) sums[channel]! += photo.rgb[i + channel]!;
      }
      for (let channel = 0; channel < 3; channel++) ground[(row * groundSize.width + column) * 3 + channel] = Math.round(sums[channel]! / 9);
    }
  }

  await mkdir(OUT, { recursive: true });
  const files = await Promise.all([
    sharp(heights, { raw: { ...grid, channels: 1 } }).webp({ lossless: true, effort: 6 }).toFile(join(OUT, `${band.name}-relief.webp`)),
    sharp(slopes, { raw: { width: slopeSize.width, height: slopeSize.height * 2, channels: 1 } }).webp({ quality: 58, effort: 6 }).toFile(join(OUT, `${band.name}-slopes.webp`)),
    sharp(ground, { raw: { ...groundSize, channels: 3 } }).webp({ quality: 66, effort: 6 }).toFile(join(OUT, `${band.name}-ground.webp`)),
    sharp(surface, { raw: { ...grid, channels: 3 } }).blur(0.6).webp({ quality: 72, effort: 6, smartSubsample: true }).toFile(join(OUT, `${band.name}-surface.webp`)),
  ]);
  console.log(`${band.name}:`, files.map((f, i) => `${['relief', 'slopes', 'ground', 'surface'][i]} ${f.width}×${f.height} ${Math.round(f.size / 1024)} KB`).join(', '), `in ${Math.round((performance.now() - started) / 1000)} s`);
}
console.log(`route ${ROUTE_KM.toFixed(3)} km`);
