import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// The favicon fallbacks, made from public/favicon.svg at build time so they
// always match it: replace the SVG and these follow. Served by
// src/pages/favicon.ico.ts and src/pages/apple-touch-icon.png.ts.

const svg = () => readFileSync('public/favicon.svg');

/** The SVG as a square PNG. High density so small sizes stay crisp. */
const png = (size: number) => sharp(svg(), { density: 600 }).resize(size, size).png().toBuffer();

export const ICO_SIZES = [16, 32, 48];

/** favicon.ico for older browsers: a 6-byte header, a 16-byte entry per size, then the PNGs. */
export async function faviconIco(): Promise<Buffer> {
  const images = await Promise.all(ICO_SIZES.map(png));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map((data, i) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(ICO_SIZES[i], 0);
    entry.writeUInt8(ICO_SIZES[i], 1);
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images]);
}

/** iPhone home-screen icon: 180px and opaque, since iOS fills transparency with black. */
export async function appleTouchIcon(): Promise<Buffer> {
  return sharp(await png(180))
    .flatten({ background: '#000' })
    .png()
    .toBuffer();
}
