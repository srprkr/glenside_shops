import { test, expect } from '@playwright/test';
import home from '../content/home.json' with { type: 'json' };

// The About photo: the starter's one photo, and the pattern for every other
// section that gets one (src/lib/images.ts).

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the photo is resized and compressed, with alt text from the content', async ({ page }) => {
  const img = page.locator('#about img');
  await expect(img).toHaveAttribute('alt', home.about.image.alt);
  await expect(img).toHaveAttribute('srcset', /480w.*800w.*1200w/);
  await expect(img).toHaveAttribute('src', /^\/_astro\/.+\.webp$/);
  // Below the fold, so it waits until it's scrolled near.
  await expect(img).toHaveAttribute('loading', 'lazy');
  // Width and height reserve its space, so the page doesn't jump as it loads.
  await expect(img).toHaveAttribute('width', /\d+/);
  await expect(img).toHaveAttribute('height', /\d+/);
});

test('photo beside the text on desktop, below it on phones', async ({ page, isMobile }) => {
  // One evaluate, so both boxes are measured at the same scroll position.
  const [text, photo] = await page.evaluate(() =>
    ['#about .text', '#about figure'].map((selector) => {
      const box = document.querySelector(selector)!.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    }),
  );
  if (isMobile) {
    expect(photo.top).toBeGreaterThanOrEqual(text.bottom);
  } else {
    expect(photo.left).toBeGreaterThanOrEqual(text.right);
  }
});
