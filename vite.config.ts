/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { sitePlugin } from './build/site-plugin.ts';
import { swPlugin } from './build/sw-plugin.ts';

export default defineConfig({
  // Root-relative URLs: real paths like /happy/playful would break relative ones.
  base: '/',
  plugins: [sitePlugin(), swPlugin()],
  build: {
    target: 'es2022',
    rollupOptions: {
      // Every other address's page is made from index.html (build/pages.ts).
      input: { index: 'index.html', about: 'about.html' },
      output: {
        manualChunks(id) {
          if (id.includes('/src/data/')) return 'data';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
});
