import { test, expect } from '@playwright/test';

// Screenshot baselines for finished sections. A failure means the section
// looks different from the approved baseline. If the change is intended,
// update baselines with `npm run test:update-screenshots` and commit them.
//
// Baselines come from Playwright's Docker image, which CI also uses: text
// renders differently on other machines. So these only run there (CI is
// set): `npm test` runs them there; `npm run test:local` skips them.
test.skip(!process.env.CI, 'screenshots run in Docker: npm test');
const sections = {
  header: 'header.top',
  hero: 'section.hero',
  moods: 'section.moods',
  walk: 'section#walk',
  shops: 'section#shops',
  events: 'section#events',
  contact: 'section#contact',
  footer: 'footer.foot',
};

// Shop hours say "Open till 6pm" or "Closed now", so every screenshot is
// taken at the same moment: a Saturday at 3pm in Glenside.
const SATURDAY_AFTERNOON = new Date('2026-12-12T15:00:00-05:00');

for (const [name, selector] of Object.entries(sections)) {
  test(`${name} looks the same`, async ({ page }) => {
    await page.clock.setFixedTime(SATURDAY_AFTERNOON);
    await page.goto('/');
    const section = page.locator(selector);
    await section.evaluate(async (el) => {
      // Hide everything else, so each section is captured at the top of the
      // page. Otherwise a height change in one section (even a fraction of a
      // pixel) shifts every section below it and fails their screenshots too.
      for (let node: Element = el; node.parentElement; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node) (sibling as HTMLElement).style.display = 'none';
        }
      }
      // Which events show, and so how tall the list is, depends on the day the
      // site was built. Leave the list out; tests/guide.spec.ts covers it.
      for (const list of el.querySelectorAll<HTMLElement>('#events .events, #events .none')) {
        list.style.display = 'none';
      }
      // The page just got shorter, so go back to the top.
      window.scrollTo(0, 0);
      // Load lazy images now instead of scrolling to them, then wait for
      // images and fonts so the screenshot doesn't race them.
      const images = [...el.querySelectorAll('img')];
      for (const img of images) img.loading = 'eager';
      await Promise.all(images.map((img) => img.decode().catch(() => undefined)));
      await document.fonts.ready;
    });
    await expect(section).toHaveScreenshot(`${name}.png`);
  });
}
