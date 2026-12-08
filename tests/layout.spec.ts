import { test, expect } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pages } from './support/pages';

// The shared <head> and body from Layout.astro, on every page the site builds
// (tests/support/pages.ts).

for (const path of pages) {
  test.describe(path, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
    });

    test("Safari doesn't restyle phone numbers in the text", async ({ page }) => {
      await expect(page.locator('meta[name="format-detection"]')).toHaveAttribute(
        'content',
        'telephone=no',
      );
    });

    // With Safari's detection off, a number typed into the copy isn't
    // tappable unless it's a tel: link.
    test('every phone number shown is a tap-to-call link', async ({ page }) => {
      const unlinked = await page.evaluate(() => {
        const phone = /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/;
        const found: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement!;
          if (parent.closest('script, style, a[href^="tel:"]')) continue;
          const match = node.textContent!.match(phone);
          if (match) found.push(match[0]);
        }
        return found;
      });
      expect(unlinked).toEqual([]);
    });
  });
}

// Reads the build output (Playwright's web server builds first), so pages
// added later, dynamic routes included, are covered without listing them.
// /thanks and the 404 are hidden from search, so they're left out.
test('every page in search has a title, a description and its own canonical link', ({
  isMobile,
}) => {
  test.skip(isMobile, 'same files on phone');
  // Built pages land in dist/client/ with a server adapter, dist/ without.
  const root = existsSync(join('dist', 'client')) ? join('dist', 'client') : 'dist';
  const htmlFiles = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      // Tina's editor.
      if (path === join(root, 'admin')) return [];
      if (entry.isDirectory()) return htmlFiles(path);
      return entry.name.endsWith('.html') ? [path] : [];
    });
  const files = htmlFiles(root).filter(
    (file) => !['404.html', join('thanks', 'index.html')].includes(relative(root, file)),
  );
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const html = readFileSync(file, 'utf8');
    const route = `/${relative(root, file)
      .replace(/(^|\/)index\.html$/, '$1')
      .replace(/\.html$/, '/')}`;
    expect(html.match(/<title>([^<]*)<\/title>/)?.[1].trim(), file).toBeTruthy();
    expect(html.match(/<meta name="description" content="([^"]*)"/)?.[1].trim(), file).toBeTruthy();
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    expect(canonical && new URL(canonical).pathname, file).toBe(route);
  }
});
