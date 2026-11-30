import { stencil } from '@stencil/vitest';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [stencil()],
  test: {
    globals: true,
  },
});
