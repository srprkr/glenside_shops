import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The npm scripts that start Astro's dev server (package.json).

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  scripts: Record<string, string>;
};

test('Astro’s dev server only runs under Tina, whose server the sections load through', () => {
  const dev = Object.entries(scripts).filter(([, command]) => command.includes('astro dev'));
  expect(dev.map(([name]) => name).sort()).toEqual(['dev', 'dev:lan']);
  for (const [name, command] of dev) expect(command, name).toContain('tinacms dev');
});

test('dev:lan is dev, served to the network too', () => {
  expect(scripts['dev:lan']).toBe(
    scripts.dev.replace('astro dev --force', 'astro dev --force --host'),
  );
  expect(scripts['dev:lan']).not.toBe(scripts.dev);
});
