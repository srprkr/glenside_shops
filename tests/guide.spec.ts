import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import home from '../content/home.json' with { type: 'json' };

// The guide's own behaviour: shop cards, category buttons, the "kind of
// Saturday" tiles, the walking map's tabs, hours and "Open right now", events
// and the mural art slots.

const shops = readdirSync('content/shops').map((file) => ({
  id: file.replace(/\.json$/, ''),
  ...JSON.parse(readFileSync(`content/shops/${file}`, 'utf8')),
}));

// A Saturday at 3pm in Glenside, and a Monday at 6am, before anything opens.
const SATURDAY_AFTERNOON = new Date('2026-12-12T15:00:00-05:00');
const MONDAY_MORNING = new Date('2026-12-14T06:00:00-05:00');

async function openAt(page: Page, time: Date) {
  await page.clock.setFixedTime(time);
  await page.goto('/');
}

/** The cards a visitor can see, by id. */
const visibleCards = (page: Page) =>
  page
    .locator('#shops .card')
    .evaluateAll((cards) =>
      cards.filter((card) => !(card as HTMLElement).hidden).map((card) => card.id),
    );

test.describe('shop cards', () => {
  test.beforeEach(({ page }) => openAt(page, SATURDAY_AFTERNOON));

  test('every shop has a card, with its id, photo, map number and hours', async ({ page }) => {
    await expect(page.locator('#shops .card')).toHaveCount(shops.length);
    const card = page.locator('#marquee-books');
    await expect(card.getByRole('heading', { level: 3 })).toHaveText('Marquee Books');
    await expect(card.locator('.meta')).toHaveText('Keswick Village · Keswick Ave');
    await expect(card.locator('img')).toHaveAttribute(
      'alt',
      'Shelves of books with a wooden ladder',
    );
    await expect(card.locator('img')).toHaveAttribute('src', /^\/_astro\/.+\.webp$/);
    await expect(card.locator('.stop')).toHaveText('Keswick Village stop 1');
    await expect(card.locator('tr[data-day="tue"]')).toHaveText('Tue10am – 6pm');
    await expect(card.locator('tr[data-day="mon"]')).toHaveText('MonClosed');
  });

  test('Directions opens a map search for the shop', async ({ page }) => {
    const href = await page
      .locator('#marquee-books')
      .getByRole('link', { name: 'Directions' })
      .getAttribute('href');
    const url = new URL(href!);
    expect(url.origin).toBe('https://www.google.com');
    expect(url.searchParams.get('query')).toBe('Marquee Books, Keswick Ave, Glenside, PA 19038');
  });

  test('shows whether each shop is open, and marks today in its hours', async ({ page }) => {
    await expect(page.locator('#marquee-books .status')).toHaveText('Open till 6pm');
    await expect(page.locator('#marquee-books .status')).toHaveClass(/\bopen\b/);
    await expect(page.locator('#half-timber-coffee .status')).toHaveText('Open till 10pm');
    await expect(page.locator('#marquee-books tr.today')).toHaveAttribute('data-day', 'sat');
    await expect(page.locator('#marquee-books tr.today')).toHaveCount(1);
  });

  test('a category button shows only its shops, and All shows every one', async ({ page }) => {
    const chips = page.getByRole('group', { name: 'Show shops by category' });
    await chips.getByRole('button', { name: 'Books', exact: true }).click();
    await expect(chips.getByRole('button', { name: 'Books', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(chips.getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    const books = shops.filter((shop) => shop.category === 'Books').map((shop) => shop.id);
    expect((await visibleCards(page)).sort()).toEqual(books.sort());
    await chips.getByRole('button', { name: 'All' }).click();
    expect(await visibleCards(page)).toHaveLength(shops.length);
  });

  test('only categories with shops get a button', async ({ page }) => {
    const categories = new Set(shops.map((shop) => shop.category));
    await expect(page.locator('#shops .chip')).toHaveCount(categories.size + 1);
  });
});

test.describe('links to a shop while a category is picked', () => {
  const chip = (page: Page, name: string) =>
    page
      .getByRole('group', { name: 'Show shops by category' })
      .getByRole('button', { name, exact: true });

  test.beforeEach(async ({ page }) => {
    await openAt(page, SATURDAY_AFTERNOON);
    await chip(page, 'Books').click();
    await expect(page.locator('#half-timber-coffee')).toBeHidden();
  });

  // Every kind of link to a card. The coffee shop isn't in Books.
  for (const [name, selector] of Object.entries({
    'a map pin': '#panel-keswick .pin',
    'the numbered list': '#panel-keswick .stops a',
    '"Open right now"': '.open-now a',
  })) {
    test(`${name} brings back a hidden card and jumps to it`, async ({ page }) => {
      await page.locator(`${selector}[href="#half-timber-coffee"]`).click();
      await expect(page).toHaveURL(/#half-timber-coffee$/);
      await expect(page.locator('#half-timber-coffee')).toBeInViewport();
      await expect(chip(page, 'All')).toHaveAttribute('aria-pressed', 'true');
      await expect(chip(page, 'Books')).toHaveAttribute('aria-pressed', 'false');
      expect(await visibleCards(page)).toHaveLength(shops.length);
    });
  }

  test('a link to a card already showing keeps the category', async ({ page }) => {
    await page.locator('#panel-keswick .pin[href="#marquee-books"]').click();
    await expect(page.locator('#marquee-books')).toBeInViewport();
    await expect(chip(page, 'Books')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#half-timber-coffee')).toBeHidden();
  });
});

test('a "kind of Saturday" tile jumps to the shops in its category', async ({ page }) => {
  await openAt(page, SATURDAY_AFTERNOON);
  const tile = home.moods.items.find((item) => item.category === 'Craft')!;
  await page.getByRole('link', { name: new RegExp(`^${tile.title}`) }).click();
  await expect(page).toHaveURL(/#shops$/);
  const craft = shops.filter((shop) => shop.category === 'Craft').map((shop) => shop.id);
  expect((await visibleCards(page)).sort()).toEqual(craft.sort());
});

test.describe('walking map', () => {
  test.beforeEach(({ page }) => openAt(page, SATURDAY_AFTERNOON));

  test('opens on Keswick Village, with its shops numbered in order', async ({ page }) => {
    const keswick = page.getByRole('tabpanel', { name: 'Keswick Village' });
    await expect(keswick).toBeVisible();
    await expect(page.locator('#panel-easton')).toBeHidden();
    const names = shops
      .filter((shop) => shop.area === 'keswick')
      .sort((a, b) => a.stop - b.stop)
      .map((shop) => shop.name);
    await expect(keswick.locator('.stops strong')).toHaveText(names);
    await expect(
      keswick.getByRole('img', { name: home.walk.areas.keswick.mapLabel }),
    ).toBeVisible();
  });

  test('clicking a tab shows its area', async ({ page }) => {
    await page.getByRole('tab', { name: /Easton Road/ }).click();
    await expect(page.getByRole('tab', { name: /Easton Road/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#panel-easton')).toBeVisible();
    await expect(page.locator('#panel-keswick')).toBeHidden();
  });

  test('the arrow keys move between tabs', async ({ page }) => {
    const keswick = page.getByRole('tab', { name: /Keswick Village/ });
    const easton = page.getByRole('tab', { name: /Easton Road/ });
    await keswick.focus();
    await page.keyboard.press('ArrowRight');
    await expect(easton).toBeFocused();
    await expect(easton).toHaveAttribute('aria-selected', 'true');
    await expect(easton).toHaveAttribute('tabindex', '0');
    await expect(keswick).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('ArrowRight');
    await expect(keswick).toBeFocused();
    await page.keyboard.press('End');
    await expect(easton).toBeFocused();
    await page.keyboard.press('Home');
    await expect(keswick).toBeFocused();
  });

  test('every pin and list item links to its shop’s card', async ({ page }) => {
    for (const shop of shops) {
      const links = page.locator(`#panel-${shop.area} a[href="#${shop.id}"]`);
      await expect(links, shop.name).toHaveCount(2);
    }
    const pin = page.getByRole('link', { name: '1. Marquee Books' });
    await expect(pin).toHaveText('1');
  });

  test('pins sit inside the map', async ({ page }) => {
    const outside = await page.locator('#panel-keswick').evaluate((panel) => {
      const map = panel.querySelector('.map')!.getBoundingClientRect();
      return [...panel.querySelectorAll('.pin')]
        .map((pin) => pin.getBoundingClientRect())
        .filter(
          (p) =>
            p.left < map.left || p.right > map.right || p.top < map.top || p.bottom > map.bottom,
        ).length;
    });
    expect(outside).toBe(0);
  });
});

test.describe('open right now', () => {
  test('lists up to five open shops, each linking to its card', async ({ page }) => {
    await openAt(page, SATURDAY_AFTERNOON);
    const box = page.locator('.open-now');
    await expect(box.getByRole('heading')).toHaveText('Open right now');
    const items = box.locator('li');
    await expect(items).toHaveCount(5);
    await expect(items.first()).toHaveText('Marquee Books open till 6pm');
    await expect(items.first().getByRole('link')).toHaveAttribute('href', '#marquee-books');
  });

  test('says so when everything is closed', async ({ page }) => {
    await openAt(page, MONDAY_MORNING);
    await expect(page.locator('.open-now li')).toHaveText([home.hero.openNow.none]);
    await expect(page.locator('#marquee-books .status')).toHaveText('Closed now');
  });

  test('keeps up while the page stays open', async ({ page }) => {
    await page.clock.install({ time: SATURDAY_AFTERNOON });
    await page.goto('/');
    const first = page.locator('.open-now li').first();
    await expect(first).toHaveText('Marquee Books open till 6pm');
    // Nothing has changed a minute later, so a focused link keeps its focus.
    await first.getByRole('link').focus();
    await page.clock.runFor('01:00');
    await expect(first.getByRole('link')).toBeFocused();
    // 6:01pm: the bookshop has closed, the coffee shop hasn't.
    await page.clock.fastForward('03:00:00');
    await expect(page.locator('#marquee-books .status')).toHaveText('Closed now');
    await expect(page.locator('#marquee-books .status')).toHaveClass(/\bclosed\b/);
    await expect(page.locator('.open-now a[href="#marquee-books"]')).toHaveCount(0);
    await expect(page.locator('.open-now a[href="#half-timber-coffee"]')).toHaveCount(1);
  });

  test('catches up as soon as someone comes back to the tab', async ({ page }) => {
    await openAt(page, SATURDAY_AFTERNOON);
    await expect(page.locator('#marquee-books .status')).toHaveText('Open till 6pm');
    await page.clock.setFixedTime(MONDAY_MORNING);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    // Well before the next minute's check.
    await expect(page.locator('#marquee-books .status')).toHaveText('Closed now');
    await expect(page.locator('#marquee-books tr.today')).toHaveAttribute('data-day', 'mon');
  });

  test('stays hidden without JavaScript, where it can’t be worked out', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('.open-now')).toBeHidden();
    await expect(page.locator('#marquee-books .status')).toBeHidden();
    // The hours table is still there.
    await expect(page.locator('#marquee-books tr[data-day="sat"]')).toHaveText('Sat10am – 6pm');
    await context.close();
  });
});

test('events: only today and later, soonest first, each with its date and area', async ({
  page,
}) => {
  await page.goto('/');
  const items = page.locator('#events .events li');
  const count = await items.count();
  if (count === 0) {
    await expect(page.locator('#events .none')).toHaveText(home.events.none);
    return;
  }
  const events = readdirSync('content/events').map((file) =>
    JSON.parse(readFileSync(`content/events/${file}`, 'utf8')),
  );
  const shown = await items.locator('h3').allTextContents();
  const dates = shown.map((title) => events.find((event) => event.title === title)!.date);
  expect(dates).toEqual([...dates].sort());
  // Built no earlier than today, so nothing before yesterday (time zones).
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  for (const date of dates) expect(date >= yesterday).toBe(true);
  await expect(items.first().locator('.when')).toHaveText(
    /^\w{3}, \w{3} \d{1,2}.* · (Keswick Village|Easton Road)$/,
  );
});

test.describe('mural art slots', () => {
  test('hold their places, empty and hidden from screen readers', async ({ page }) => {
    await page.goto('/');
    const slots = page.locator('.art-slot');
    for (const name of [
      'hero-corner-bl',
      'hero-corner-tr',
      'hero-garland',
      'band-garland',
      'map-sprig',
      'listing-sprig',
      'footer-bed',
    ]) {
      await expect(page.locator(`[data-slot="${name}"]`).first(), name).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    }
    // Edge vines on the hero and beside the cream sections.
    await expect(page.locator('[data-slot="edge-left"]')).toHaveCount(2);
    for (const slot of await slots.all()) {
      await expect(slot).toHaveCSS('pointer-events', 'none');
    }
  });

  test('#slots outlines every slot for the artist', async ({ page }) => {
    await page.goto('/#slots');
    await expect(page.locator('html')).toHaveClass(/show-slots/);
    await expect(page.locator('[data-slot="hero-corner-bl"]')).toHaveCSS('outline-style', 'dashed');
  });
});

test('"Add my shop" is only as wide as its label', async ({ page }) => {
  await page.goto('/');
  const [button, label] = await page.locator('#list .button').evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const style = getComputedStyle(el);
    const sides = [
      style.paddingLeft,
      style.paddingRight,
      style.borderLeftWidth,
      style.borderRightWidth,
    ];
    return [
      el.getBoundingClientRect().width,
      range.getBoundingClientRect().width + sides.reduce((sum, side) => sum + parseFloat(side), 0),
    ];
  });
  expect(button).toBeCloseTo(label, 0);
});

test('the demo bar says the shops are samples', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.demo-bar')).toHaveText(home.demo);
});
