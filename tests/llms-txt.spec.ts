import { test, expect, type APIRequestContext } from '@playwright/test';

const load = async (request: APIRequestContext) => {
  const response = await request.get('/llms.txt');
  expect(response.ok()).toBe(true);
  return { response, text: await response.text() };
};

test.describe('llms.txt', () => {
  test('is served as plain text', async ({ request }) => {
    const { response } = await load(request);
    expect(response.headers()['content-type']).toContain('text/plain');
  });

  test('follows the format: h1, quote, plain text, then only link lists', async ({ request }) => {
    const { text } = await load(request);
    const lines = text.split('\n');
    expect(lines[0]).toMatch(/^# .+/);
    expect(lines[2]).toMatch(/^> .+/);
    expect(lines.filter((line) => /^# /.test(line))).toHaveLength(1);
    expect(lines.filter((line) => /^#{3,} /.test(line))).toHaveLength(0);
    for (const line of lines.slice(lines.findIndex((line) => line.startsWith('## ')))) {
      if (line && !line.startsWith('## '))
        expect(line).toMatch(/^- \[.+\]\(https:\/\/.+\)(: .+)?$/);
    }
  });

  test('has the contact details', async ({ request }) => {
    const { text } = await load(request);
    expect(text).toContain('Phone: 215-555-0100');
    expect(text).toContain('Email: hello@example.com');
  });
});
