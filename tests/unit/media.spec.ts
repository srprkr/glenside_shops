import { test, expect } from '@playwright/test';
import { mediaPath } from '../../src/lib/media';

// The Netlify build reads content from Tina Cloud, which returns image
// fields as its own media URLs; they must find the same files as local paths.

test('local content paths are kept as they are', () => {
  expect(mediaPath('/assets/images/about.jpg')).toBe('/assets/images/about.jpg');
});

test("Tina Cloud's media URLs map to the local file", () => {
  expect(mediaPath('https://assets.tina.io/0a1b2c3d-client/about.jpg')).toBe(
    '/assets/images/about.jpg',
  );
});

test('other URLs are left alone', () => {
  expect(mediaPath('https://example.com/about.jpg')).toBe('https://example.com/about.jpg');
});
