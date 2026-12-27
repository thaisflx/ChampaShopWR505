import { defineConfig, devices } from '@playwright/test'

// Les tests de bout en bout tournent sur le build de production
// (npm run build, puis node .output/server/index.mjs), comme demandé.
export default defineConfig({
  testDir: './tests/e2e',
  // Interdit les test.only oubliés en CI
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node .output/server/index.mjs',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
})
