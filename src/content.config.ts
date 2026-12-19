import { defineCollection } from 'astro:content'
import { glob, type Loader } from 'astro/loaders'
import { esquemaNota } from './lib/blog'
import { cargarFichas } from './lib/ficha/cargar'
import { aVista, socioSchema } from './lib/ficha/vista'

/** Loader del Content Layer: las fichas aprobadas (o las de ejemplo) armadas para las páginas. */
function loaderFichas(): Loader {
  return {
    name: 'fichas-d1',
    load: async ({ store, logger, parseData }) => {
      const { fichas, fuente, muestras } = await cargarFichas()
      logger.info(`${fichas.length} fichas desde ${fuente === 'd1' ? 'D1' : 'el ejemplo'}.`)
      if (muestras.length > 0) logger.info(`${muestras.length} fichas de muestra (no se publican en producción).`)
      const anio = new Date().getFullYear()
      const socios = [...fichas.map((f) => aVista(f, anio)), ...muestras.map((f) => aVista(f, anio, { muestra: true }))]
      store.clear()
      for (const socio of socios) {
        const data = await parseData({ id: socio.slug, data: socio })
        store.set({ id: socio.slug, data })
      }
    }
  }
}

export const collections = {
  socios: defineCollection({ loader: loaderFichas(), schema: socioSchema }),
  /** Notas del blog: `src/content/blog/<id>.md`, el nombre del archivo es la URL. */
  blog: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/blog' }),
    schema: ({ image }) => esquemaNota(image)
  })
}
