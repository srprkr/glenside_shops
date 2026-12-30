import { test, expect } from '@playwright/test';

const SITE = 'https://glensideshops.com'; // `site` in astro.config.mjs

test.describe('sitemap and robots.txt', () => {
  test('robots.txt allows crawling and points to the sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.ok()).toBe(true);
    const robots = await response.text();
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).not.toMatch(/^Disallow:/m);
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
  });

  test('sitemap lists the public pages and leaves out /thanks', async ({ request }) => {
    const index = await request.get('/sitemap-index.xml');
    expect(index.ok()).toBe(true);
    const locations = (xml: string) =>
      [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
    const [first] = locations(await index.text());
    const sitemap = await request.get(new URL(first).pathname);
    expect(sitemap.ok()).toBe(true);
    // Add each new page here.
    expect(locations(await sitemap.text()).sort()).toEqual([`${SITE}/`]);
  });
});
