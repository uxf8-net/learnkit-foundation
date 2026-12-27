import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Story tests: every story of every package, rendered and its `play` function run in a real Chromium.
// This is also what the "Run tests" widget in the Storybook sidebar drives. Run it with
// `pnpm test:storybook` (it needs the Stencil build of the components: `pnpm build`). The specs of a
// package (`unit`) and the coverage thresholds stay in that package.

export default defineConfig({
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({
            configDir: fileURLToPath(new URL('./.storybook', import.meta.url)),
            storybookScript: 'pnpm storybook',
          }),
        ],
        test: {
          name: 'storybook',
          // Registers the built components, which Storybook itself loads from preview-head.html.
          setupFiles: ['./.storybook/vitest.setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
