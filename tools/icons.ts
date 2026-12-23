/** Makes the icons of the site from the icon of the app: node tools/icons.ts */
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const SOURCE = new URL('../src/assets/brand/icon.png', import.meta.url).pathname;
const PUBLIC = new URL('../public/', import.meta.url);

/** The app's icon is a full square; browser tabs do not round it as iOS does. */
async function icon(size: number, rounded: boolean): Promise<Buffer> {
  const image = sharp(SOURCE).resize(size, size);
  if (rounded) {
    const corner = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.225}"/></svg>`);
    image.composite([{ input: corner, blend: 'dest-in' }]);
  }
  return image.png({ compressionLevel: 9, palette: size <= 192 }).toBuffer();
}

/** An .ico file with one PNG inside: a six-byte header, a sixteen-byte entry, then the picture. */
function ico(png: Buffer, size: number): Buffer {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head.writeUInt8(size, 6);
  head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(head.length, 18);
  return Buffer.concat([head, png]);
}

await Promise.all([
  writeFile(new URL('favicon.ico', PUBLIC), ico(await icon(32, true), 32)),
  writeFile(new URL('icon-192.png', PUBLIC), await icon(192, true)),
  writeFile(new URL('apple-touch-icon.png', PUBLIC), await icon(180, false)),
]);
