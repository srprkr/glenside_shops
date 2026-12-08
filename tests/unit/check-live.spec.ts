import { test, expect } from '@playwright/test';
import { checkLive, liveAddress } from '../../scripts/check-live.mjs';

// `npm run check:live` runs against the deployed site, so here it runs
// against a made-up one: a healthy site, then one broken thing at a time.

type Site = Record<string, { status?: number; headers?: Record<string, string>; body?: string }>;

const healthy = (): Site => ({
  '/admin': { status: 302, headers: { location: '/admin/index.html#/~/' } },
  '/admin/index.html': {
    headers: { 'x-robots-tag': 'noindex' },
    body: '<script type="module" src="/admin/assets/index-AbC123.js"></script>',
  },
  '/admin/assets/index-AbC123.js': {
    body: 'apiUrl:"https://content.tinajs.io/4.1/content/3f2a9c1e-client/github/main"',
  },
  '/': { body: '<link rel="preload" href="/_astro/0123456789abcdef.woff2" />' },
  '/_astro/0123456789abcdef.woff2': {
    headers: { 'cache-control': 'public, max-age=31536000, immutable' },
  },
});

const fakeFetch = (site: Site) => async (url: string) => {
  const page = site[new URL(url).pathname];
  if (!page) return new Response('Not found', { status: 404 });
  return new Response(page.body ?? '', { status: page.status ?? 200, headers: page.headers });
};

const check = (site: Site) => checkLive('https://example.com', fakeFetch(site));

test('a correctly deployed site passes', async () => {
  expect(await check(healthy())).toEqual([]);
});

test('catches /admin not redirecting to the live preview', async () => {
  const site = healthy();
  site['/admin'] = { status: 302, headers: { location: '/admin/index.html' } };
  expect(await check(site)).toEqual([expect.stringContaining('/admin should redirect')]);
});

test('catches an editor built locally instead of against Tina Cloud', async () => {
  const site = healthy();
  site['/admin/assets/index-AbC123.js'] = {
    body: 'apiUrl:"https://content.tinajs.io/4.1/content/null/github/main"',
  };
  expect(await check(site)).toEqual([expect.stringContaining('Tina Cloud')]);
});

test('catches a missing editor', async () => {
  const site = healthy();
  delete site['/admin/index.html'];
  expect(await check(site)).toEqual([expect.stringContaining("editor isn't deployed")]);
});

test('catches the editor without noindex', async () => {
  const site = healthy();
  site['/admin/index.html'].headers = {};
  expect(await check(site)).toEqual([expect.stringContaining('X-Robots-Tag: noindex')]);
});

test('catches the home page marked noindex, by header or meta tag', async () => {
  const byHeader = healthy();
  byHeader['/'].headers = { 'x-robots-tag': 'noindex' };
  expect(await check(byHeader)).toEqual([expect.stringContaining('drop out of search')]);
  const byMeta = healthy();
  byMeta['/'].body += '<meta name="robots" content="noindex" />';
  expect(await check(byMeta)).toEqual([expect.stringContaining('drop out of search')]);
});

test('catches built files without the year-long cache', async () => {
  const site = healthy();
  site['/_astro/0123456789abcdef.woff2'].headers = { 'cache-control': 'public, max-age=0' };
  expect(await check(site)).toEqual([expect.stringContaining('cached for a year')]);
});

test('checks the address given, or the site in astro.config.mjs', () => {
  expect(liveAddress(['https://jenkintown-shops.example.workers.dev/'], '')).toBe(
    'https://jenkintown-shops.example.workers.dev',
  );
  expect(liveAddress([], "  site: 'https://client.com',")).toBe('https://client.com');
  expect(() => liveAddress([], '')).toThrow('No address');
});
