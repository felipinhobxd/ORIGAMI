import { defineConfig } from '@playwright/test';
import { limits } from './src/domain/events';

const runBudget = limits.startupMs + limits.timeoutMs;
export default defineConfig({
  testDir: './tests',
  timeout: 75_000,
  expect: { timeout: runBudget + 2500 },
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    viewport: { width: 1440, height: 960 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
