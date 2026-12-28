// Smoke test of the built demo (dist/index.html), opened straight from disk.
// Run `npm run build` first, then `npm run smoke`.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.js',
  timeout: 180000,
  workers: 4,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    // A control that is not there fails in seconds, not after the whole timeout.
    actionTimeout: 20000
  }
});
