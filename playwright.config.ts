import { defineConfig } from '@playwright/test';
import { limits } from './src/domain/events';

const runBudget = limits.startupMs + limits.timeoutMs;
const previewPort = Number(process.env.ORIGAMI_TEST_PORT ?? 4173);
const previewUrl = `http://127.0.0.1:${previewPort}`;
export default defineConfig({
  testDir: './tests',
  timeout: 75_000,
  expect: { timeout: runBudget + 2500 },
  workers: 2,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  use: {
    baseURL: previewUrl,
    viewport: { width: 1440, height: 960 },
    trace: { mode: 'retain-on-failure', screenshots: false },
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${previewPort} --strictPort`,
    url: previewUrl,
    reuseExistingServer: false,
  },
});
