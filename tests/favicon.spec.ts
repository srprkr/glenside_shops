import { test, expect } from '@playwright/test';

const icons = [
  { selector: 'link[rel="icon"][type="image/svg+xml"]', href: '/favicon.svg', type: 'svg' },
  { selector: 'link[rel="icon"][sizes="32x32"]', href: '/favicon.ico', type: 'icon' },
  { selector: 'link[rel="apple-touch-icon"]', href: '/apple-touch-icon.png', type: 'png' },
];

for (const icon of icons) {
  test(`${icon.href} is linked and served`, async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator(icon.selector)).toHaveAttribute('href', icon.href);
    const res = await request.get(icon.href);
    expect(res.ok()).toBe(true);
    expect(res.headers()['content-type']).toContain(icon.type);
  });
}

test('SVG favicon has outlined letters, not text that needs a web font', async ({ request }) => {
  const svg = await (await request.get('/favicon.svg')).text();
  expect(svg).not.toContain('<text');
  expect(svg).toContain('<path');
});

// favicon.ico and apple-touch-icon.png are made from favicon.svg at build time
// (src/lib/icons.ts), so they can't fall out of step with it.
test('favicon.ico holds the SVG at 16, 32 and 48px', async ({ request }) => {
  const ico = Buffer.from(await (await request.get('/favicon.ico')).body());
  expect(ico.readUInt16LE(2)).toBe(1); // an icon file
  const count = ico.readUInt16LE(4);
  const sizes = Array.from({ length: count }, (_, i) => ico.readUInt8(6 + 16 * i));
  expect(sizes).toEqual([16, 32, 48]);
});

test('the iPhone home-screen icon is 180px and opaque', async ({ request }) => {
  const png = Buffer.from(await (await request.get('/apple-touch-icon.png')).body());
  // The PNG header: width and height, then color type 2 (RGB, no transparency).
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  expect(png.readUInt8(25)).toBe(2);
});
