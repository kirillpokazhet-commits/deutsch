import { defineConfig } from '@playwright/test';

const port = 4391;
const baseURL = `http://127.0.0.1:${port}/`;
export default defineConfig({
  testDir: './tests/design',
  outputDir: './playwright-report/design-artifacts',
  workers: 1,
  timeout: 60_000,
  use: { baseURL, channel: process.env.DEUTSCHKURS_BROWSER, reducedMotion: 'reduce' },
  webServer: {
    command: 'npm run design:lab',
    url: baseURL + 'design-system/',
    env: { DEUTSCHKURS_DESIGN_PORT: String(port), ASTRO_TELEMETRY_DISABLED: '1' },
    reuseExistingServer: false,
  },
});
