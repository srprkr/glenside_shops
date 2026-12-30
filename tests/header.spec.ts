import { test, expect } from '@playwright/test';

const links = ['Walking map', 'Shops', 'This month', 'List your shop'];

test.describe('header', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('logo links home with an accessible name', async ({ page }) => {
    const logo = page.getByRole('link', { name: 'Glenside Shops, home' });
    await expect(logo).toHaveAttribute('href', '#top');
    await expect(logo).toBeVisible();
  });

  // Outlined, so it looks the same before the web fonts load (or if they don't).
  test('logo is an outlined SVG that takes the header text color', async ({ page }) => {
    const svg = page.getByRole('link', { name: 'Glenside Shops, home' }).locator('svg');
    await expect(svg).toHaveCount(1);
    await expect(svg.locator('text')).toHaveCount(0);
    await expect(svg.locator('g[fill="currentColor"] path')).toHaveCount(1);
  });

  test('main nav has the section links and the contact button', async ({ page }) => {
    // includeHidden: on phones the nav is collapsed until Menu is pressed.
    const nav = page.getByRole('navigation', { name: 'Main', includeHidden: true });
    for (const name of links) {
      await expect(nav.getByRole('link', { name, exact: true, includeHidden: true })).toHaveCount(
        1,
      );
    }
    await expect(
      nav.getByRole('link', { name: 'List your shop', includeHidden: true }),
    ).toHaveAttribute('href', '#list');
  });

  test('desktop shows the nav and hides the Menu button', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop layout only');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
  });

  test('phone collapses the nav behind the Menu button', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout only');
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toHaveAttribute('aria-controls', 'main-nav');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  });

  test('logo fits on one line beside the Menu button on phones', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout only');
    const logo = await page.getByRole('link', { name: 'Glenside Shops, home' }).boundingBox();
    const menu = await page.getByRole('button', { name: 'Menu' }).boundingBox();
    expect(logo && menu).toBeTruthy();
    expect(logo!.x + logo!.width).toBeLessThanOrEqual(menu!.x);
    expect(Math.abs(logo!.y + logo!.height / 2 - (menu!.y + menu!.height / 2))).toBeLessThan(4);
  });
});

test.describe('phone menu', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout only');
    await page.goto('/');
  });

  test('Menu opens the nav and becomes Close', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    const close = page.getByRole('button', { name: 'Close' });
    await expect(close).toHaveAttribute('aria-expanded', 'true');
  });

  test('icon is two bars that turn into an X when open', async ({ page }) => {
    const bars = page.locator('.menu-icon i');
    await expect(bars).toHaveCount(2);
    await expect(page.locator('.menu-icon')).toHaveAttribute('aria-hidden', 'true');
    for (const bar of await bars.all()) await expect(bar).toHaveCSS('transform', 'none');
    await page.getByRole('button', { name: 'Menu' }).click();
    // Rotated ±45°: the matrix's first value is cos(45°) ≈ 0.707.
    for (const bar of await bars.all()) {
      await expect(bar).toHaveCSS('transform', /^matrix\(0\.707/);
    }
  });

  test('button is a little shorter on phones, still a comfortable tap target', async ({ page }) => {
    const box = (await page.getByRole('button', { name: 'Menu' }).boundingBox())!;
    expect(box.height).toBe(38);
    expect(box.width).toBeGreaterThanOrEqual(44);
  });

  test('Close shuts it again', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  test('following a link closes the menu', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Shops' })
      .click();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page).toHaveURL(/#shops$/);
  });

  test('Escape closes it and returns focus to the button', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link').first().focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });
});
