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
  use: {
    baseURL: previewUrl,
    browserName: 'chromium',
    viewport: { width: 1440, height: 960 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${previewPort} --strictPort`,
    url: previewUrl,
    reuseExistingServer: false,
  },
});
