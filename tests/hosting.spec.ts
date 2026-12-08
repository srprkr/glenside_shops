import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

// The site runs as a Cloudflare Worker. `astro preview` runs the built Worker
// in Cloudflare's own runtime and applies public/_headers and
// public/_redirects, so these are the responses visitors get. After a deploy,
// `npm run check:live` checks the same things on the live site.

// Server responses are the same on every device: run once.
test.skip(({ isMobile }) => isMobile, 'same responses on phone');

test.describe('built files are cached for a year', () => {
  test('/_astro files get the long cache header', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const asset = html.match(/["'(](\/_astro\/[^"')]+)/)?.[1];
    expect(asset).toBeDefined();
    const response = await request.head(asset!);
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  });

  test('pages are not cached that way, so a deploy shows up right away', async ({ request }) => {
    for (const path of ['/', '/thanks/', '/robots.txt']) {
      const cache = (await request.head(path)).headers()['cache-control'] ?? '';
      expect(cache, path).not.toContain('immutable');
    }
  });

  test('every file in /_astro has a fingerprint in its name', () => {
    const files = readdirSync('dist/client/_astro', { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(file).toMatch(/^[0-9a-f]{16}\.woff2$|\.[\w-]{8,}\.\w+$/);
  });
});

test.describe('Tina on Cloudflare', () => {
  test('/admin opens the editor on the live preview', async ({ request }) => {
    for (const path of ['/admin', '/admin/']) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(302);
      expect(response.headers()['location'], path).toBe('/admin/index.html#/~/');
    }
  });

  test('only the editor is noindex, never the site', async ({ request }) => {
    // The local build keeps the editor itself in .tina-build/, but its bridge
    // script is always in /admin.
    const editorFile = await request.head('/admin/bridge.js');
    expect(editorFile.status()).toBe(200);
    expect(editorFile.headers()['x-robots-tag']).toBe('noindex');
    for (const path of ['/', '/thanks/', '/robots.txt', '/sitemap-index.xml']) {
      expect((await request.head(path)).headers()['x-robots-tag'], path).toBeUndefined();
    }
  });

  test('the deploy build uses Tina Cloud, not local mode', () => {
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(scripts['build:cloudflare']).toMatch(/^tinacms build -c /);
    expect(scripts['build:cloudflare']).not.toContain('--local');
  });
});

test('unknown addresses get the 404 page', async ({ request }) => {
  const response = await request.get('/no-such-page');
  expect(response.status()).toBe(404);
  expect(await response.text()).toContain('<main');
});
