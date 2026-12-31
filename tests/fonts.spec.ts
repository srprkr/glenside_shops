import { test, expect } from '@playwright/test';

// Each font is registered under a CSS variable in astro.config.mjs.
const fonts = [
  { cssVariable: '--heading', weight: 400 },
  { cssVariable: '--body', weight: 400 },
  { cssVariable: '--body', weight: 600 },
  { cssVariable: '--body', weight: 700 },
];

for (const { cssVariable, weight } of fonts) {
  test(`self-hosted font ${cssVariable} ${weight} loads`, async ({ page }) => {
    await page.goto('/');
    const loaded = await page.evaluate(
      async ([name, w]) => {
        // Load only the self-hosted face (first in the stack), not the
        // local() fallbacks, which depend on the machine's installed fonts.
        const stack = getComputedStyle(document.documentElement).getPropertyValue(name);
        const primary = stack.split(',')[0].trim();
        const faces = await document.fonts.load(`${w} 16px ${primary}`);
        return faces.map((face) => face.family);
      },
      [cssVariable, weight] as const,
    );
    expect(loaded.length).toBeGreaterThan(0);
  });
}

test('fonts are served from this site, not Google', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(req.url())) external.push(req.url());
  });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  expect(external).toEqual([]);
});
