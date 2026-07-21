// One-off asset pipeline: converts assets/sweet-home.jpg into optimized WebP
// crops used by the UI. Run with: node scripts/optimize-images.mjs
// (sharp is a devDependency; the generated .webp files are committed, so
// nothing at runtime depends on sharp.)

import sharp from 'sharp';
import { mkdir } from 'fs/promises';

const SRC = new URL('../assets/sweet-home.jpg', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const OUT = new URL('../public/img/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');

await mkdir(OUT, { recursive: true });

// Full-height hero for the auth split screen (portrait-ish crop)
await sharp(SRC)
  .resize(1100, 1400, { fit: 'cover', position: 'entropy' })
  .webp({ quality: 72 })
  .toFile(`${OUT}villa-hero.webp`);

// Wide, compact crop for the dashboard welcome banner (house centered)
await sharp(SRC)
  .resize(1600, 420, { fit: 'cover', position: sharp.strategy.attention })
  .webp({ quality: 72 })
  .toFile(`${OUT}villa-banner.webp`);

// Small square crop for empty states / decorative corners
await sharp(SRC)
  .resize(640, 480, { fit: 'cover', position: sharp.strategy.attention })
  .webp({ quality: 70 })
  .toFile(`${OUT}villa-card.webp`);

console.log('Optimized images written to public/img/');
