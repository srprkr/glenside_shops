import type { ImageMetadata } from 'astro';
import { mediaPath } from './media';

// Content stores image paths the way Tina's media manager writes them, e.g.
// "/assets/images/about.jpg" (relative to src/). Looking them up here lets
// Astro resize and compress them at build time. Tina Cloud's media URLs map
// back to the same files (./media.ts). Uploads land in src/assets/images/.
const images = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/images/*.{jpg,jpeg,png,webp}',
  { eager: true },
);

/** The image at a content path. Fails the build if it's missing. */
export function contentImage(src: string): ImageMetadata {
  const path = mediaPath(src);
  const image = images[`/src${path}`];
  if (!image) throw new Error(`No image at src${path}`);
  return image.default;
}
