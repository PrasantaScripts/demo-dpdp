import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Component and unit tests (test_spec.md §0: web tests live in /web/tests).
// They render real components in jsdom with the API layer mocked.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['./tests/setup.js'],
    // Heavy component tests (consent designer, notices, data tables) can pass
    // 5 s on a loaded machine; the limit guards against hangs, not speed.
    testTimeout: 15000
  }
});
