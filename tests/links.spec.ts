import { test, expect } from '@playwright/test';

// Every page a visitor can reach, including the two kept out of search.
const pages = ['/', '/thanks/', '/no-such-page'];

test.describe('links', () => {
  for (const path of pages) {
    test(`${path}: every link on this site goes somewhere real`, async ({ page, request }) => {
      await page.goto(path);
      const hrefs = await page
        .locator('a[href]')
        .evaluateAll((links) => [...new Set(links.map((a) => (a as HTMLAnchorElement).href))]);
      const { origin } = new URL(page.url());
      const internal = hrefs.filter((href) => new URL(href).origin === origin);
      expect(internal.length).toBeGreaterThan(0);

      for (const href of internal) {
        const { pathname, hash } = new URL(href);
        const response = await request.get(pathname);
        expect(response.ok(), `${href} on ${path}`).toBe(true);
        if (hash) {
          const html = await response.text();
          expect(html, `${href} on ${path} has no target`).toContain(`id="${hash.slice(1)}"`);
        }
      }
    });

    test(`${path}: no id is used twice`, async ({ page }) => {
      await page.goto(path);
      const ids = await page
        .locator('[id]')
        .evaluateAll((elements) => elements.map((element) => element.id));
      const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
      expect(repeated).toEqual([]);
    });
  }
});
