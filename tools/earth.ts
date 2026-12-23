/**
 * Bakes the two pictures of the globe: lights at night, colours by day.
 *
 *   node tools/earth.ts
 *
 * NASA Black Marble and Blue Marble, from GIBS. Public domain, credited in the page footer.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const CACHE = join(import.meta.dirname, '..', '.cache', 'earth');
const OUT = join(import.meta.dirname, '..', 'src', 'assets', 'earth');
const WMS = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=4096&HEIGHT=2048&FORMAT=image/png&STYLES=';

async function picture(name: string, query: string): Promise<Buffer> {
  const file = join(CACHE, `${name}.png`);
  try {
    return await readFile(file);
  } catch {
    // Not downloaded yet.
  }
  const response = await fetch(`${WMS}&${query}`, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`${name}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, bytes);
  return bytes;
}

const [night, day] = await Promise.all([
  picture('night', 'LAYERS=VIIRS_Black_Marble&TIME=2016-01-01'),
  picture('day', 'LAYERS=BlueMarble_ShadedRelief_Bathymetry'),
]);
await mkdir(OUT, { recursive: true });

const { data, info } = await sharp(night).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const lights = new Uint8Array(info.width * info.height);
for (let i = 0; i < lights.length; i++) {
  // Snow and moonlit deserts are blue-grey, lamps are warm: keep what has more red than blue.
  lights[i] = Math.max(0, Math.min(255, Math.round((data[i * 3]! * 1.15 - data[i * 3 + 2]! * 0.55 - 14) * 1.25)));
}
const files = await Promise.all([
  sharp(lights, { raw: { width: info.width, height: info.height, channels: 1 } }).webp({ quality: 62, effort: 6 }).toFile(join(OUT, 'night.webp')),
  sharp(day).removeAlpha().resize(2048, 1024).webp({ quality: 68, effort: 6 }).toFile(join(OUT, 'day.webp')),
]);
console.log(files.map((f) => `${f.width}×${f.height} ${Math.round(f.size / 1024)} KB`).join(', '));
