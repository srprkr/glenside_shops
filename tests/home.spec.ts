import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { pages } from './support/pages';
import site from '../content/site.json' with { type: 'json' };

// Lengths that avoid truncation in search results. Descriptions are kept short
// enough for phone results, which cut off sooner than desktop.
const TITLE_MAX = 60;
const DESCRIPTION_MIN = 70;
const DESCRIPTION_MAX = 120;
// Search copy outlives the day it was written.
const STALE = /\b(today|tonight|this week|this weekend)\b/i;

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('title and description fit in search results', async ({ page }) => {
    expect((await page.title()).length).toBeLessThanOrEqual(TITLE_MAX);
    const description =
      (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    expect(description.length).toBeGreaterThanOrEqual(DESCRIPTION_MIN);
    expect(description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });

  test("title and description don't say anything that goes stale", async ({ page }) => {
    const description =
      (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    expect(await page.title()).not.toMatch(STALE);
    expect(description).not.toMatch(STALE);
  });

  test('has one h1, a canonical address and a share image', async ({ page, request }) => {
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://glensideshops.com/',
    );
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await request.get(new URL(image!).pathname)).ok()).toBe(true);
  });

  test('every section the nav points to exists', async ({ page }) => {
    for (const id of ['walk', 'shops', 'events', 'contact']) {
      await expect(page.locator(`section#${id} h2`).first()).toBeVisible();
    }
    // "List your shop" goes to the box in the events band.
    await expect(page.locator('#list h2')).toHaveText('Own a shop in Glenside?');
  });

  test('never scrolls sideways', async ({ page }) => {
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client);
  });

  // The exact text, spaces included: Astro drops the space Footer.astro keeps
  // with {' '} if the line is wrapped differently.
  test('footer has the note and the credit link', async ({ page }) => {
    const lines = page.locator('footer p');
    await expect(lines.nth(0)).toHaveText(
      'Glenside Shops is a free guide to independent shops in Glenside, PA 19038.',
    );
    await expect(lines.nth(1)).toHaveText('Built by Old York Digital');
    await expect(lines.nth(1).getByRole('link')).toHaveAttribute(
      'href',
      'https://oldyorkdigital.com',
    );
  });

  // Only the profiles in site.json, none until the site has some.
  test('social icons link out in a new tab, with big enough tap targets', async ({ page }) => {
    const links = page.locator('#contact .social a');
    await expect(links).toHaveCount(site.social.length);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener');
      await expect(link).toHaveAttribute('aria-label', /.+/);
      const box = (await link.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('describes the guide and every shop for search engines', async ({ page }) => {
    const script = page.locator('script[type="application/ld+json"]');
    const schema = JSON.parse((await script.textContent()) ?? '');
    const [website, list] = schema['@graph'];
    expect(website['@type']).toBe('WebSite');
    expect(website.url).toBe('https://glensideshops.com/');
    expect(list['@type']).toBe('ItemList');
    expect(list.itemListElement).toHaveLength(readdirSync('content/shops').length);
    const first = list.itemListElement[0].item;
    expect(first).toMatchObject({ '@type': 'BookStore', name: 'Marquee Books' });
    expect(first.url).toBe('https://glensideshops.com/#marquee-books');
    // Every shop's card is on the page, where its url points.
    for (const { item } of list.itemListElement) {
      await expect(page.locator(new URL(item.url).hash)).toHaveCount(1);
    }
  });
});

test.describe('page speed', () => {
  for (const path of pages) {
    test(`${path}: no separate stylesheets to wait on`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0);
      expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain(
        'Figtree',
      );
    });
  }
});

test('structured data stays off the thanks page, which is hidden from search', async ({ page }) => {
  await page.goto('/thanks/');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});
