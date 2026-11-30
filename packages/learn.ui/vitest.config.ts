import { defineConfig } from 'vitest/config';
import { stencil } from '@stencil/vitest';

export default defineConfig({
  plugins: [stencil()],
  test: {
    globals: true,
  },
});