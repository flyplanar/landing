/** Downloads web-mercator tiles once, keeps them in .cache, and samples them as one big picture. */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import type { LatLon } from '../src/lib/geo.ts';

const CACHE = join(import.meta.dirname, '..', '.cache', 'tiles');

export interface TileSource {
  name: string;
  zoom: number;
  url(z: number, x: number, y: number): string;
}

const mercator = ({ lat, lon }: LatLon, zoom: number): [number, number] => {
  const size = 256 * 2 ** zoom;
  const s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * size, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size];
};

async function load(source: TileSource, x: number, y: number): Promise<Buffer> {
  const file = join(CACHE, source.name, String(source.zoom), `${x}-${y}`);
  try {
    return await readFile(file);
  } catch {
    // Not downloaded yet.
  }
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(source.url(source.zoom, x, y), { signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      await mkdir(join(CACHE, source.name, String(source.zoom)), { recursive: true });
      await writeFile(`${file}.part`, bytes);
      await rename(`${file}.part`, file);
      return bytes;
    } catch (error) {
      if (attempt === 3) throw new Error(`${source.name} ${source.zoom}/${x}/${y}`, { cause: error });
    }
  }
}

/** Every tile that covers `points`, decoded to RGB and stitched together. */
export async function mosaic(source: TileSource, points: readonly LatLon[]) {
  const pixels = points.map((p) => mercator(p, source.zoom));
  const x0 = Math.floor(Math.min(...pixels.map((p) => p[0])) / 256) - 1;
  const x1 = Math.floor(Math.max(...pixels.map((p) => p[0])) / 256) + 1;
  const y0 = Math.floor(Math.min(...pixels.map((p) => p[1])) / 256) - 1;
  const y1 = Math.floor(Math.max(...pixels.map((p) => p[1])) / 256) + 1;
  const width = (x1 - x0 + 1) * 256;
  const height = (y1 - y0 + 1) * 256;
  const rgb = new Uint8Array(width * height * 3);
  const jobs: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) jobs.push([x, y]);
  const total = jobs.length;
  await Promise.all(
    Array.from({ length: 24 }, async () => {
      for (let job = jobs.pop(); job; job = jobs.pop()) {
        const [x, y] = job;
        const tile = await sharp(await load(source, x, y)).removeAlpha().toColourspace('srgb').raw().toBuffer();
        for (let row = 0; row < 256; row++) {
          rgb.set(tile.subarray(row * 768, row * 768 + 768), (((y - y0) * 256 + row) * width + (x - x0) * 256) * 3);
        }
      }
    }),
  );
  console.log(`${source.name} z${source.zoom}: ${total} tiles, ${width} × ${height}`);
  return {
    rgb,
    width,
    height,
    /** Position of a point in the stitched picture, in pixels. */
    at(p: LatLon): [number, number] {
      const [x, y] = mercator(p, source.zoom);
      return [x - x0 * 256 - 0.5, y - y0 * 256 - 0.5];
    },
  };
}
