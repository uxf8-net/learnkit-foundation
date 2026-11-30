import { stencilVitestPlugin } from '@stencil/vitest/plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [stencilVitestPlugin()],
  test: {
    globals: true,
  },
});
