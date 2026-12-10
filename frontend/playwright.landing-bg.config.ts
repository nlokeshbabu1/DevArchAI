import { defineConfig, devices } from '@playwright/test'

/** Isolated config for landing background verification — no E2E backend required. */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /(landing-background-verify|auth-pages-verify|auth-layout-responsive)\.spec\.ts/,
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5174',
    screenshot: 'off',
    video: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5174',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})