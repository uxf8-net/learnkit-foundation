import { fileURLToPath } from 'node:url';
import { defineVitestConfig } from '@stencil/vitest/config';
import { stencilVitestPlugin } from '@stencil/vitest/plugin';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';

// Two projects. `unit` is the specs next to the sources, run in Stencil's mock DOM. `storybook` runs
// every story in a real Chromium and is what the Storybook sidebar's test widget drives; run it with
// `pnpm test:storybook`. `pnpm test` and `pnpm test:coverage` run only `unit`, which needs no browser.

export default defineVitestConfig({
  stencilConfig: './stencil.config.ts',
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        // Stencil's plugin and environment belong to the unit specs; the stories must not inherit them.
        plugins: [stencilVitestPlugin()],
        test: {
          name: 'unit',
          environment: 'stencil',
          include: ['src/**/*.spec.{ts,tsx}'],
        },
      },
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
    coverage: {
      provider: 'v8',
      // The sources that ship: components, shared helpers. Tests, stories and generated typings don't.
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/__tests__/**',
        'src/**/__stories__/**',
        'src/stories/**',
        'src/**/*.spec.*',
        'src/**/*.stories.*',
        'src/components.d.ts',
        // Only re-exports (commented out until the public entry point is defined): no code to cover.
        'src/index.ts',
      ],
      reporter: ['text-summary', 'lcov', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      // The quality gate: Milestone 1.4 asks for 80%+. Enforcing 90% on every file (not just on
      // average) keeps headroom, and stops one weak component from hiding behind the others.
      thresholds: {
        perFile: true,
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
