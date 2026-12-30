import { test, expect, type Page } from '@playwright/test';

// Click-to-edit (Tina's visual editing, src/lib/islands.ts). The live editing
// needs Tina's editor running (npm run dev), so these check the pieces it
// relies on, and that visitors are unaffected.

// Each page's editable sections in <main>, in order; the first is primary.
const pageIslands: [string, string[]][] = [
  ['/', ['hero', 'moods', 'walk', 'shops', 'events', 'contact']],
  ['/thanks/', ['thanks']],
  ['/no-such-page', ['notFound']],
];

for (const [path, names] of pageIslands) {
  test(`${path}: its sections are editable islands, the first one primary`, async ({ page }) => {
    await page.goto(path);
    const islands = page.locator('main [data-tina-island]');
    await expect(islands).toHaveCount(names.length);
    for (const [i, name] of names.entries()) {
      await expect(islands.nth(i)).toHaveAttribute('data-tina-island', `/tina-island/${name}`);
      // The page's own document, which the editor opens first.
      if (i === 0) await expect(islands.nth(i)).toHaveAttribute('data-tina-island-primary', '');
      else await expect(islands.nth(i)).not.toHaveAttribute('data-tina-island-primary');
    }
  });
}

test('every page has the header and footer islands, none primary', async ({ page }) => {
  for (const [path, header] of [
    ['/', 'header'],
    ['/thanks/', 'header?minimal=1'],
    ['/no-such-page', 'header?minimal=1'],
  ]) {
    await page.goto(path);
    for (const name of [header, 'footer']) {
      const island = page.locator(`body > [data-tina-island="/tina-island/${name}"]`);
      await expect(island, path).toHaveCount(1);
      await expect(island, path).not.toHaveAttribute('data-tina-island-primary');
    }
  }
});

test('the wrappers leave the layout alone', async ({ page }) => {
  await page.goto('/');
  for (const island of await page.locator('[data-tina-island]').all()) {
    await expect(island).toHaveCSS('display', 'contents');
  }
});

test('fields are marked so clicking them opens the right one', async ({ page }) => {
  await page.goto('/');
  for (const [selector, field] of [
    ['header .mark', 'site.name'],
    ['header .nav a >> nth=0', 'site.nav.links.0'],
    ['header .nav .button', 'site.nav.cta'],
    ['.hero h1', 'home.hero.heading'],
    ['.demo-bar', 'home.demo'],
    ['.hero .kicker', 'home.hero.kicker'],
    ['.hero .photo', 'home.hero.photo'],
    ['.moods .tile strong >> nth=1', 'home.moods.items.1.title'],
    ['#tab-easton', 'home.walk.areas.easton.label'],
    ['#walk .map-note >> nth=0', 'home.walk.mapNote'],
    ['#shops h2', 'home.shops.heading'],
    ['#events-heading', 'home.events.heading'],
    ['#list h2', 'home.listing.heading'],
    ['#contact h2', 'home.contact.heading'],
    ['label[for="f-name"] span', 'home.contact.form.nameLabel'],
    ['#contact .who', 'site.contact.person'],
    ['footer p >> nth=0', 'site.footer.note'],
  ]) {
    await expect(page.locator(selector), selector).toHaveAttribute(
      'data-tina-field',
      new RegExp(`${field.replaceAll('.', '\\.')}$`),
    );
  }
  await page.goto('/thanks/');
  await expect(page.locator('main h1')).toHaveAttribute(
    'data-tina-field',
    /home\.contact\.thanks\.heading$/,
  );
});

test("visitors never load Tina's editor", async ({ page }) => {
  const editor: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/admin/')) editor.push(req.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(editor).toEqual([]);
});

test.describe('the island route only answers the editor', () => {
  test('refuses a plain GET', async ({ request }) => {
    expect((await request.get('/tina-island/hero')).status()).toBe(405);
  });

  test("refuses a POST that isn't the editor's preview request", async ({ request }) => {
    expect((await request.post('/tina-island/hero', { data: { anything: true } })).status()).toBe(
      404,
    );
  });
});

/** What the editor does as someone types: replace a section with a fresh copy. */
async function swapInFreshCopy(page: Page, selector: string) {
  await page.evaluate((selector) => {
    const section = document.querySelector(selector)!;
    section.replaceWith(section.cloneNode(true));
  }, selector);
}

test('the phone menu still works after the editor swaps in a fresh header', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'phone layout only');
  await page.goto('/');
  await swapInFreshCopy(page, 'header.top');
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
});

test('the contact form still sends in place after the editor swaps in a fresh copy', async ({
  page,
}) => {
  await page.goto('/');
  await swapInFreshCopy(page, '#contact');
  let posted = false;
  await page.route('**/*', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posted = true;
    return route.fulfill({ status: 200, body: '' });
  });
  await page.getByLabel('Your name').fill('Pat Example');
  await page.getByLabel('Email or phone').fill('pat@example.com');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.locator('form[name="contact"] .form-success')).toBeVisible();
  await expect(page).toHaveURL(/\/(#.*)?$/);
  expect(posted).toBe(true);
});

test('tabs, category buttons and hours still work after the editor swaps in fresh copies', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T15:00:00-05:00'));
  await page.goto('/');
  // A fresh copy arrives with its statuses unfilled, as the server renders it.
  await page.evaluate(() => {
    for (const selector of ['#walk', '#shops']) {
      const section = document.querySelector(selector)!;
      const copy = section.cloneNode(true) as Element;
      for (const status of copy.querySelectorAll<HTMLElement>('[data-hours]')) {
        status.hidden = true;
        status.textContent = '';
      }
      section.replaceWith(copy);
    }
  });
  await expect(page.locator('#marquee-books .status')).toHaveText('Open till 6pm');
  await page.getByRole('tab', { name: /Easton Road/ }).click();
  await expect(page.locator('#panel-easton')).toBeVisible();
  await page.getByRole('button', { name: 'Music', exact: true }).click();
  await expect(page.locator('#marquee-books')).toBeHidden();
  await expect(page.locator('#second-act-records')).toBeVisible();
});
