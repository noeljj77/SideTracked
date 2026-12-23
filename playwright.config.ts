import { defineConfig } from '@playwright/test'

// Set E2E_PORT if another program is using 4173.
const PORT = Number(process.env.E2E_PORT ?? 4173)

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI, // a stray test.only must not turn CI green
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Uses the Chrome already on the machine. On a fresh CI box run: npx playwright install chrome
    channel: 'chrome',
    // Drawing the graph in software is what makes these slow; CI machines have no graphics card to use.
    launchOptions: { args: process.env.CI ? [] : ['--enable-gpu'] },
    trace: 'retain-on-failure',
  },
  webServer: {
    // A production build, not the dev server: tests run in parallel and a cold dev server transforms files on
    // demand, which made the first lazy import (the trail map) flaky. It is also closer to what ships.
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // Blank out .env.local, so tests here run without accounts exactly as CI does and never reach the real Firebase.
    env: {
      VITE_FIREBASE_API_KEY: '',
      VITE_FIREBASE_AUTH_DOMAIN: '',
      VITE_FIREBASE_PROJECT_ID: '',
      VITE_FIREBASE_APP_ID: '',
    },
    timeout: 120_000,
  },
})
