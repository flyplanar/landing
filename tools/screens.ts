/**
 * Prepares the captures of the app for the page.
 *
 *   node tools/screens.ts <folder with fr/ and en/ captures> [name…]   all of them, or only some
 *
 * Stills become WebP at their full size (Astro makes the smaller ones). Clips become small H.264
 * files whose end melts into their beginning, so that they loop without a jump. Needs ffmpeg.
 */
import { execFile } from 'node:child_process';
import { mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

const run = promisify(execFile);
const [source, ...names] = process.argv.slice(2);
if (!source) throw new Error('Usage: node tools/screens.ts <folder> [name…]');
const wanted = (name: string) => names.length === 0 || names.includes(name);

const STILLS = ['flight-ready', 'flight', 'inflight-map-light', 'inflight-pfd', 'lock-screen', 'logbook', 'logbook-fun', 'friend'];
/** Name, seconds kept, seconds of cross-fade between the end and the start. */
const CLIPS = [['inflight-map', 12.6, 0.8], ['inflight-pfd', 12.4, 0.6], ['logbook-globe', 13.8, 0.5]] as const;

const kilobytes = async (file: string) => `${Math.round((await stat(file)).size / 1024)} KB`;

async function still(locale: string, name: string) {
  const out = join('src/assets/screens', locale, `${name}.webp`);
  await sharp(join(source!, locale, `${name}.png`)).flatten({ background: '#000' }).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(out);
  console.log(out, await kilobytes(out));
}

async function clip(locale: string, [name, length, fade]: (typeof CLIPS)[number]) {
  const out = join('src/assets/clips', locale, `${name}.mp4`);
  const size = 'fps=30,scale=620:1348:flags=lanczos,format=yuv420p,setsar=1';
  // [end] fades into [start]: the clip opens on the frame that follows its last one.
  const graph = [
    `[0:v]${size},trim=0:${length},setpts=PTS-STARTPTS,split[a][b]`,
    `[a]trim=${fade}:${length},setpts=PTS-STARTPTS[body]`,
    `[b]trim=0:${fade},setpts=PTS-STARTPTS[head]`,
    `[body][head]xfade=transition=fade:duration=${fade}:offset=${(length - 2 * fade).toFixed(3)}[v]`,
  ].join(';');
  await run('ffmpeg', ['-v', 'error', '-y', '-i', join(source!, locale, `${name}.mp4`), '-filter_complex', graph, '-map', '[v]', '-an', '-map_metadata', '-1',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-preset', 'veryslow', '-crf', '27', '-tune', 'animation', '-movflags', '+faststart', out]);
  console.log(out, await kilobytes(out));
}

const locales = ['fr', 'en'];
for (const locale of locales) for (const kind of ['screens', 'clips']) await mkdir(join('src/assets', kind, locale), { recursive: true });
await Promise.all([
  ...locales.flatMap((locale) => STILLS.filter(wanted).map((name) => still(locale, name))),
  ...locales.flatMap((locale) => CLIPS.filter(([name]) => wanted(name)).map((item) => clip(locale, item))),
]);
