import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Two kinds of specs. `*.spec.tsx` run in a real Chromium with the real components of `@uxf8/learn.ui` (build it first:
// `pnpm build`): what React does with a custom element (properties, events, classes, refs, server rendering) is only
// true in a browser. `*.node.spec.ts` read files, to check the wrappers against the components that `learn.ui` builds.
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.*', 'src/index.ts', 'src/__examples__/**', 'src/__stories__/**'],
      reporter: ['text-summary', 'json-summary'],
      reportsDirectory: './coverage',
      // The same gate as @uxf8/learn.ui: 90% on every file.
      thresholds: { perFile: true, statements: 90, branches: 90, functions: 90, lines: 90 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.spec.tsx'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      { extends: true, test: { name: 'node', include: ['src/**/*.node.spec.ts'] } },
    ],
  },
});
