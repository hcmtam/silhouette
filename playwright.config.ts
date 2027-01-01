import { defineConfig } from '@playwright/test'

// a build for a folder is served from that folder, as GitHub Pages does
const base = process.env.NEXT_BASE_PATH
const site = base
  ? `rm -rf .next/site && mkdir -p .next/site && cp -R out .next/site${base} && cp out/404.html .next/site && bunx serve .next/site`
  : 'bunx serve out'

export default defineConfig({
  testDir: './e2e',
  // GitHub's machines draw the globe without a graphics chip, which is slow
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  // a second try records a trace of what went wrong
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3311', channel: 'chrome', trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `${site} -l 3311`,
    url: `http://localhost:3311${base ?? ''}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
