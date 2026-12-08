import { test, expect } from '@playwright/test';

// Guards for palette swaps: changing the tokens in global.css shouldn't leave
// the browser theme color behind, or put buttons in their own section's color.

type Rgb = [number, number, number];

function parseRgb(css: string): Rgb {
  const parts = css
    .match(/[\d.]+/g)
    ?.slice(0, 3)
    .map(Number);
  if (!parts || parts.length < 3) throw new Error(`Not an rgb color: ${css}`);
  return parts as Rgb;
}

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// WCAG 2 contrast ratio.
function contrast(a: Rgb, b: Rgb): number {
  const lum = (c: Rgb) => {
    const [r, g, bl] = c.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('theme-color meta matches the --dark token', async ({ page }) => {
  await page.goto('/');
  const meta = await page.locator('meta[name="theme-color"]').getAttribute('content');
  const dark = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.color = 'var(--dark)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  expect(hexToRgb(meta!)).toEqual(parseRgb(dark));
});

for (const path of ['/', '/thanks', '/no-such-page']) {
  test(`buttons on ${path} stand out from their section and have readable text`, async ({
    page,
  }) => {
    await page.goto(path);
    const buttons = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.button:not(.ghost)')]
        .filter((el) => el.checkVisibility())
        .map((el) => {
          const section = el.closest<HTMLElement>('.on-dark') ?? document.body;
          const style = getComputedStyle(el);
          return {
            label: el.textContent?.trim() ?? '',
            background: style.backgroundColor,
            text: style.color,
            ground: getComputedStyle(section).backgroundColor,
          };
        }),
    );
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) {
      const bg = parseRgb(b.background);
      // 3:1 for the button shape against its section (WCAG 1.4.11),
      // 4.5:1 for its label (WCAG 1.4.3).
      expect(contrast(bg, parseRgb(b.ground)), `${b.label} vs section`).toBeGreaterThanOrEqual(3);
      expect(contrast(bg, parseRgb(b.text)), `${b.label} label`).toBeGreaterThanOrEqual(4.5);
    }
  });
}
