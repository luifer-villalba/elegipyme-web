import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

const site = (process.env.PUBLIC_SITE_URL || 'https://elegipyme.org').replace(/\/+$/, '')

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  image: {
    // Las fotos de los socios vienen de cualquier dominio (las carga la planilla).
    remotePatterns: [{ protocol: 'https' }]
  },
  vite: { plugins: [tailwindcss()] }
})
