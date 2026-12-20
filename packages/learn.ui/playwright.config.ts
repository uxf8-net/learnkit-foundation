import { defineConfig, devices } from '@playwright/test';

const port = 6100;
const { CI, E2E_ALL_BROWSERS } = process.env;

// End-to-end tests against the built Storybook of the monorepo (`pnpm build-storybook`, built by
// `@uxf8/learn.storybook`). Chromium only by default,
// to keep runs fast. Set E2E_ALL_BROWSERS=1 to also run Firefox and WebKit (Safari's engine), e.g.
// before a release: `E2E_ALL_BROWSERS=1 pnpm test:e2e` (after `playwright install firefox webkit`).
// In GitHub the suite runs from the manually triggered `e2e` workflow, not from CI.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'node e2e/serve.mjs',
    url: `http://127.0.0.1:${port}/index.json`,
    reuseExistingServer: !CI,
    env: { PORT: String(port) },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(E2E_ALL_BROWSERS
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
});
