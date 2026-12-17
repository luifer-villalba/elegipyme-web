/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config'

// getViteConfig compila los .astro: las pruebas de bloques los renderizan con el container de Astro.
export default getViteConfig({
  test: { include: ['tests/**/*.test.ts'], environment: 'node' }
})
