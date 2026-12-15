import { defineVitestConfig } from '@stencil/vitest/config';
import { stencilVitestPlugin } from '@stencil/vitest/plugin';

export default defineVitestConfig({
  stencilConfig: './stencil.config.ts',
  plugins: [stencilVitestPlugin()],
  test: {
    globals: true,
    environment: 'stencil',
    include: ['src/**/*.spec.{ts,tsx}'],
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
