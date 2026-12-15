import { defineConfig, devices } from '@playwright/test';

const port = 6100;
const { CI } = process.env;

// End-to-end tests against the built Storybook (`pnpm build-storybook`), in the three engines
// that matter for a component library: Chromium (Chrome, Edge), Firefox and WebKit (Safari).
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
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
