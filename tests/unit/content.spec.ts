import { test, expect } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { AREAS } from '../../src/content.schema';

// Checks across files, which one file's schema can't make: the numbers on each
// map run 1, 2, 3 without gaps or repeats, and every tile leads to some shops.

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const shops = readdirSync('content/shops').map((file) => read(`content/shops/${file}`));
const home = read('content/home.json');

for (const area of AREAS) {
  test(`${area}: the map numbers run 1, 2, 3… with no gaps or repeats`, () => {
    const stops = shops
      .filter((shop) => shop.area === area)
      .map((shop) => shop.stop)
      .sort((a, b) => a - b);
    expect(stops.length).toBeGreaterThan(0);
    expect(stops).toEqual(stops.map((_, i) => i + 1));
  });
}

test('every "kind of Saturday" tile has shops to show', () => {
  for (const item of home.moods.items) {
    expect(
      shops.some((shop) => shop.category === item.category),
      item.title,
    ).toBe(true);
  }
});

test('every photo in the content is in src/assets/images', () => {
  const photos = [
    home.hero.photo.src,
    ...home.moods.items.map((item: { photo: string }) => item.photo),
    ...shops.map((shop) => shop.photo.src),
  ];
  for (const src of photos) expect(existsSync(`src${src}`), src).toBe(true);
});
