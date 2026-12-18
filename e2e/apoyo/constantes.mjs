import { fileURLToPath } from 'node:url'

// Claves de prueba públicas de Turnstile: siempre pasan. https://developers.cloudflare.com/turnstile/troubleshooting/testing/
export const TURNSTILE = { sitio: '1x00000000000000000000AA', secreto: '1x0000000000000000000000000000000AA' }
export const PUERTO = 8790
export const ESTADO = fileURLToPath(new URL('../../.wrangler/e2e/', import.meta.url))
