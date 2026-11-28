import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4322' + (process.env.DEUTSCHKURS_GITHUB_PAGES === 'true' ? '/deutsch/' : '/');
const channel = process.env.DEUTSCHKURS_BROWSER;
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 60_000,
  use: { baseURL, channel },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4322',
    url: baseURL,
    reuseExistingServer: false,
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
});
