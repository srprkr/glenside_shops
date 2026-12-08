import { defineConfig, devices } from '@playwright/test';

const PORT = 4322;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // list: progress in the terminal. html: `npx playwright show-report`
  // to inspect failures, including a slider for screenshot diffs.
  reporter: [['list'], ['html', { open: 'never' }]],
  // Baselines from tests/visual.spec.ts. Text renders differently per OS,
  // so each platform keeps its own set.
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}/{projectName}/{arg}{ext}',
  use: {
    baseURL: `http://localhost:${PORT}`,
  },
  projects: [
    // Pure logic, no browser needed: run once.
    { name: 'unit', testMatch: 'unit/**' },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: 'unit/**' },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testIgnore: 'unit/**' },
  ],
  // Test the production build, not the dev server.
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // Astro 7 backgrounds `astro preview` when it detects an AI agent;
    // keep it in the foreground so Playwright can manage it.
    env: { CLAUDECODE: '', AI_AGENT: '' },
  },
});
