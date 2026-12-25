import { defineConfig } from '@playwright/test'
const channel = process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined)
const url = 'http://127.0.0.1:5362'
export default defineConfig({
  testDir: 'e2e',
  timeout: 40_000,
  expect: { timeout: 7600 },
  reporter: 'list',
  workers: 1,
  use: {
    baseURL: url,
    headless: true,
    viewport: { width: 1365, height: 920 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    reducedMotion: 'reduce',
    channel,
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--disable-background-networking'] },
  },
  globalSetup: './e2e/preview.ts',
})
