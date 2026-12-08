import { test, expect, type Page } from '@playwright/test';

const headerBox = async (page: Page) => (await page.locator('header.top').boundingBox())!;

const headerVariable = (page: Page) =>
  page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')),
  );

const scrollTo = (page: Page, y: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);

// Where an element sits on the page (not on screen), to catch content jumping.
const pageY = (page: Page, selector: string) =>
  page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().top + scrollY, selector);

test.describe('sticky header', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
  });

  test('--header-height matches the real header', async ({ page }) => {
    expect(await headerVariable(page)).toBeCloseTo((await headerBox(page)).height, 0);
  });

  test('--header-height still matches once scrolled', async ({ page }) => {
    await scrollTo(page, 300);
    // Re-read both each time: the variable switches when the scroll event
    // fires, and the header takes a moment to finish shrinking (phones).
    await expect
      .poll(async () => Math.abs((await headerBox(page)).height - (await headerVariable(page))))
      .toBeLessThan(0.5);
  });

  test('slims down on phones once scrolled, and grows back at the top', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'phone layout only');
    const full = (await headerBox(page)).height;
    await scrollTo(page, 300);
    await expect.poll(async () => (await headerBox(page)).height).toBe(56);
    await scrollTo(page, 0);
    await expect.poll(async () => (await headerBox(page)).height).toBe(full);
  });

  test('keeps its full size on desktop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop layout only');
    await scrollTo(page, 300);
    await page.waitForTimeout(300);
    expect((await headerBox(page)).height).toBe(104);
  });

  test('content below does not jump when the header slims', async ({ page }) => {
    const before = await pageY(page, '#services');
    await scrollTo(page, 300);
    await page.waitForTimeout(300);
    expect(await pageY(page, '#services')).toBeCloseTo(before, 0);
  });

  test('stays at the top of the screen while scrolling', async ({ page, isMobile }) => {
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect.poll(async () => (await headerBox(page)).y).toBe(0);
    // Phones reach the nav through the Menu button; desktop shows it directly.
    const control = isMobile
      ? page.getByRole('button', { name: 'Menu' })
      : page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Get in touch' });
    await expect(control).toBeInViewport();
  });

  test('jumping to a section lands below the header, not under it', async ({ page, isMobile }) => {
    if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'About' })
      .click();
    const header = await headerBox(page);
    // Smooth scrolling takes a moment; wait for the section to settle.
    await expect
      .poll(async () => (await page.locator('#about').boundingBox())!.y)
      .toBeCloseTo(header.y + header.height, 0);
  });

  test('keyboard focus is never hidden behind the header', async ({ page }) => {
    // Park the page so a contact link sits under the header, start focus
    // just before it (without scrolling), then Tab to it.
    const target = page.locator('#contact .card .lines a').first();
    await target.evaluate((el) =>
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 40),
    );
    await page.evaluate(() => {
      const before = document.querySelector<HTMLElement>('#contact .card .who')!;
      before.tabIndex = -1;
      before.focus({ preventScroll: true });
    });
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    const header = await headerBox(page);
    // Within a pixel: the browser scrolls in whole pixels, but the page's
    // content can be fractional pixels tall.
    await expect
      .poll(async () => (await target.boundingBox())!.y)
      .toBeGreaterThanOrEqual(header.y + header.height - 1);
  });
});
