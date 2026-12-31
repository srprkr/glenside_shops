import { test, expect } from '@playwright/test';

test.describe('404 page', () => {
  test('answers a missing address with a 404 status', async ({ page }) => {
    const response = await page.goto('/no-such-page');
    expect(response?.status()).toBe(404);
  });

  test('says so and links back home', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page).toHaveTitle('Page not found | Glenside Shops');
    await expect(page.locator('h1')).toHaveText("We can't find that page");
    await expect(page.getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  test('has the simple header, with the logo linking home', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByRole('link', { name: 'Glenside Shops, home' })).toHaveAttribute(
      'href',
      '/',
    );
    await expect(page.getByRole('link', { name: 'Services' })).toHaveCount(0);
  });

  test('stays out of search results', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  test('fills the window, with the footer at the bottom', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1400 });
    await page.goto('/no-such-page');
    const footerBottom = await page.evaluate(
      () => document.querySelector('footer')!.getBoundingClientRect().bottom,
    );
    expect(footerBottom).toBeCloseTo(1400, 0);
  });
});
