import { defineVitestConfig } from '@stencil/vitest/config';
import { stencilVitestPlugin } from '@stencil/vitest/plugin';

// One project, `unit`: the specs next to the sources, run in Stencil's mock DOM (no browser). The story
// tests (every story in a real Chromium) belong to the Storybook package: `pnpm test:storybook`.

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
