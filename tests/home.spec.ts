import { test, expect } from '@playwright/test';
import { pages } from './support/pages';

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
      'https://example.com/',
    );
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await request.get(new URL(image!).pathname)).ok()).toBe(true);
  });

  test('every section the nav points to exists', async ({ page }) => {
    for (const id of ['services', 'about', 'contact']) {
      await expect(page.locator(`section#${id} h2`)).toHaveCount(1);
    }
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
  test('footer has the current year, legal name and location', async ({ page }) => {
    await expect(page.locator('footer')).toHaveText(
      `© ${new Date().getFullYear()} Business Name LLC, Town, State`,
    );
  });

  test('social icons link out in a new tab, with big enough tap targets', async ({ page }) => {
    const links = page.locator('#contact .social a');
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener');
      await expect(link).toHaveAttribute('aria-label', /.+/);
      const box = (await link.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('describes the business for search engines', async ({ page }) => {
    const script = page.locator('script[type="application/ld+json"]');
    const schema = JSON.parse((await script.textContent()) ?? '');
    expect(schema['@type']).toBe('LocalBusiness');
    expect(schema.url).toBe('https://example.com/');
    expect(schema.telephone).toBe('+1-215-555-0100');
    expect(schema.sameAs.length).toBeGreaterThan(0);
  });
});

test.describe('page speed', () => {
  for (const path of pages) {
    test(`${path}: no separate stylesheets to wait on`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0);
      expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain(
        'Inter',
      );
    });
  }
});

test('structured data stays off the thanks page, which is hidden from search', async ({ page }) => {
  await page.goto('/thanks/');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});
