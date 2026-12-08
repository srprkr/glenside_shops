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
    const unchecked = results.incomplete.find((r) => r.id === 'color-contrast');
    expect(unchecked?.nodes.map((n) => n.target.join(' ')) ?? []).toEqual([]);
  });
}
