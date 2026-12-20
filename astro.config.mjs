import { defineConfig } from 'astro/config'
import { rm } from 'node:fs/promises'
import tailwindcss from '@tailwindcss/vite'
import { EN_PRODUCCION } from './src/config'

const site = (process.env.PUBLIC_SITE_URL || 'https://entrepymes.com.py').replace(/\/+$/, '')

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  image: {
    // Las fotos de los socios vienen de cualquier dominio (las carga la planilla).
    remotePatterns: [{ protocol: 'https' }]
  },
  integrations: [
    {
      // Las imágenes de las fichas de muestra (public/muestra/) no se publican en producción.
      name: 'sin-muestras-en-produccion',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          if (EN_PRODUCCION) await rm(new URL('muestra/', dir), { recursive: true, force: true })
        }
      }
    }
  ],
  vite: { plugins: [tailwindcss()] }
})
