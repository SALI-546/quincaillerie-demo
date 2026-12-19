import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'essais',
  fullyParallel: true,
  workers: 4,
  timeout: 45000,
  expect: { timeout: 6000 },
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4310', viewport: { width: 360, height: 740 }, locale: 'fr-FR', screenshot: 'only-on-failure' },
  webServer: { command: 'node essais/serveur.mjs 4310', url: 'http://localhost:4310/', reuseExistingServer: true },
})
