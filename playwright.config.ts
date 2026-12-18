import { defineConfig, devices } from '@playwright/test'
import { PUERTO } from './e2e/apoyo/constantes.mjs'

// En WSL sin libasound: E2E_LD_LIBRARY_PATH=/ruta/a/libasound pnpm test:e2e
const libs = process.env.E2E_LD_LIBRARY_PATH

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 60_000,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PUERTO}`,
    viewport: { width: 360, height: 780 },
    hasTouch: true,
    trace: 'retain-on-failure',
    launchOptions: libs ? { env: { ...process.env, LD_LIBRARY_PATH: libs } } : {}
  },
  webServer: {
    command: 'node e2e/apoyo/servidor.mjs',
    url: `http://localhost:${PUERTO}/sumate/cargar`,
    timeout: 300_000,
    reuseExistingServer: false,
    stdout: 'pipe'
  }
})
