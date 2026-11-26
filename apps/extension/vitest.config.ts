import path from 'path';
import { defineConfig } from 'vitest/config';

// A separate config, because the config in vite.config.ts loads the Chrome
// extension plugin. The tests do not need it.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
  },
});
