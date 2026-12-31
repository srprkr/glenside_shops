import { test, expect, type Page } from '@playwright/test';

// The live contact form (Netlify Forms). Real submissions only work once
// deployed, so these tests stand in for Netlify by answering the form's POST.

const form = (page: Page) => page.locator('form[name="contact"]');

async function fillRequired(page: Page) {
  await page.getByLabel('Your name').fill('Pat Example');
  await page.getByLabel('Email or phone').fill('pat@example.com');
  await page
    .getByLabel('Anything else? Address, hours, a website')
    .fill('Open Tuesday to Sunday, 10 to 6.');
}

/** Answers the form's POST like Netlify would, and records what was sent. */
async function fakeNetlify(page: Page, status: number, delayMs = 0) {
  const sent: string[] = [];
  await page.route('**/*', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    sent.push(request.postData() ?? '');
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
    await route.fulfill({ status, body: '' });
  });
  return sent;
}

test.describe('contact form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('is set up for Netlify Forms, with a spam trap', async ({ page }) => {
    await expect(form(page)).toHaveAttribute('data-netlify', 'true');
    await expect(form(page)).toHaveAttribute('netlify-honeypot', 'bot-field');
    await expect(form(page)).toHaveAttribute('action', '/thanks/');
    await expect(form(page).locator('input[name="form-name"]')).toHaveAttribute('value', 'contact');
    // The trap is invisible to people (and to screen readers).
    await expect(form(page).locator('input[name="bot-field"]')).toBeHidden();
  });

  test('sends in place and says thanks', async ({ page }) => {
    const sent = await fakeNetlify(page, 200);
    await fillRequired(page);
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(form(page).locator('.form-success')).toBeVisible();
    await expect(page).toHaveURL(/\/(#.*)?$/); // stayed on the home page
    // Netlify needs the form name, and the fields arrive URL-encoded.
    const body = new URLSearchParams(sent[0]);
    expect(body.get('form-name')).toBe('contact');
    expect(body.get('name')).toBe('Pat Example');
    expect(body.get('contact')).toBe('pat@example.com');
    // Cleared for a fresh message.
    await expect(page.getByLabel('Your name')).toHaveValue('');
  });

  test('shows "Sending…" and blocks double sends while it waits', async ({ page }) => {
    await fakeNetlify(page, 200, 800);
    await fillRequired(page);
    const button = form(page).locator('button[type="submit"]');
    await button.click();
    await expect(button).toHaveText('Sending…');
    await expect(button).toBeDisabled();
    await expect(form(page).locator('.form-success')).toBeVisible();
    await expect(button).toHaveText('Send request');
    await expect(button).toBeEnabled();
  });

  test('if sending fails, says so, offers phone and email, and keeps the message', async ({
    page,
  }) => {
    await fakeNetlify(page, 500);
    await fillRequired(page);
    await page.getByRole('button', { name: 'Send request' }).click();
    const error = form(page).locator('.form-error');
    await expect(error).toBeVisible();
    await expect(error.getByRole('link', { name: '215-555-0100' })).toBeVisible();
    await expect(error.getByRole('link', { name: 'hello@example.com' })).toBeVisible();
    await expect(error).toContainText('215-555-0100 or hello@example.com.');
    await expect(form(page).locator('.form-success')).toBeHidden();
    await expect(page.getByLabel('Your name')).toHaveValue('Pat Example');
  });

  test('the notification email names the sender and replies to them', async ({ page }) => {
    const sent = await fakeNetlify(page, 200);
    await fillRequired(page);
    await page.getByLabel('Shop name', { exact: true }).fill("Pat's Bakery");
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(form(page).locator('.form-success')).toBeVisible();
    const body = new URLSearchParams(sent[0]);
    expect(body.get('subject')).toBe(
      "Glenside Shops | Listing request from Pat Example (Pat's Bakery)",
    );
    expect(body.get('email')).toBe('pat@example.com'); // Netlify's Reply-To
  });

  test('a phone number leaves Reply-To empty, and no business is fine', async ({ page }) => {
    const sent = await fakeNetlify(page, 200);
    await page.getByLabel('Your name').fill('Pat Example');
    await page.getByLabel('Email or phone').fill('267-555-0100');
    await page.getByRole('button', { name: 'Send request' }).click();
    await expect(form(page).locator('.form-success')).toBeVisible();
    const body = new URLSearchParams(sent[0]);
    expect(body.get('subject')).toBe('Glenside Shops | Listing request from Pat Example');
    expect(body.get('email')).toBe('');
  });

  test('without JavaScript the subject falls back to the submission ID', async ({ page }) => {
    await expect(form(page).locator('input[name="subject"]')).toHaveAttribute(
      'value',
      'Glenside Shops | Listing request (%{submissionId})',
    );
  });

  test('messages are announced to screen readers', async ({ page }) => {
    await expect(form(page).locator('.form-status')).toHaveAttribute('role', 'status');
  });
});

test.describe('/thanks page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/thanks/');
  });

  test('thanks the visitor and links back home', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Thanks, we got your message');
    await expect(page.getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute(
      'href',
      '/',
    );
    await expect(page.getByRole('link', { name: '215-555-0100' })).toBeVisible();
  });

  test('fills the window, with the footer at the bottom', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1400 });
    const footerBottom = await page.evaluate(
      () => document.querySelector('footer')!.getBoundingClientRect().bottom,
    );
    expect(footerBottom).toBeCloseTo(1400, 0);
  });

  test('stays out of search results', async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  test('has the simple header: the logo links home, no section links', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Glenside Shops, home' })).toHaveAttribute(
      'href',
      '/',
    );
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveCount(0);
  });
});

test('the home page is not marked noindex', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});
