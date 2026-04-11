import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/recorder',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  timeout: 300000, // 5分钟超时

  use: {
    trace: 'on-first-retry',
    headless: true,
    channel: 'chrome',
    executablePath: '/usr/bin/google-chrome',
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: undefined,
        executablePath: '/usr/bin/google-chrome',
      },
    },
  ],
});
