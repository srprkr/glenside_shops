import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pages } from './support/pages';

// Automated WCAG 2.2 AA checks (contrast, names, landmarks, ...). They catch
// about a third of issues; keyboard and screen-reader passes stay manual.
// Every page the site builds (tests/support/pages.ts).

for (const path of pages) {
  test(`${path} has no automatically detectable WCAG AA issues`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    // axe skips text it can't work out the background for (e.g. inside an
    // element with ::before/::after) and lists it as incomplete. Fail on
    // that too, so contrast is actually checked everywhere.
    // The one exception: axe can't measure text inside an SVG, so the maps'
    // street names are checked by the test below instead.
    const unchecked = results.incomplete.find((r) => r.id === 'color-contrast');
    const isMapText = (n: { html: string }) => n.html.startsWith('<text');
    expect(
      unchecked?.nodes.filter((n) => !isMapText(n)).map((n) => n.target.join(' ')) ?? [],
    ).toEqual([]);
  });
}

// WCAG 2 contrast ratio between two rgb() colors.
function contrast(a: string, b: string): number {
  const lum = (css: string) => {
    const [r, g, bl] = css
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map((v) => {
        const c = Number(v) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// The map's labels sit on the white streets or the sand ground, so each needs
// 4.5:1 against both.
test('street names and notes on the maps are readable', async ({ page }) => {
  await page.goto('/');
  const colors = await page.evaluate(() => {
    const map = document.querySelector('.map')!;
    const street = getComputedStyle(map.querySelector('.st-fill')!).stroke;
    return {
      grounds: [getComputedStyle(map).backgroundColor, street],
      fills: [
        ...new Set(
          [...document.querySelectorAll('.mapsvg text')].map((t) => getComputedStyle(t).fill),
        ),
      ],
    };
  });
  expect(colors.fills.length).toBeGreaterThan(0);
  for (const fill of colors.fills) {
    for (const ground of colors.grounds) {
      expect(contrast(fill, ground), `${fill} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
