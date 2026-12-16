import { defineCollection } from 'astro:content'
import type { Loader } from 'astro/loaders'
import { cargarFichas } from './lib/ficha/cargar'
import { aVista, socioSchema } from './lib/ficha/vista'

/** Loader del Content Layer: las fichas aprobadas (o las de ejemplo) armadas para las páginas. */
function loaderFichas(): Loader {
  return {
    name: 'fichas-d1',
    load: async ({ store, logger, parseData }) => {
      const { fichas, fuente } = await cargarFichas()
      logger.info(`${fichas.length} fichas desde ${fuente === 'd1' ? 'D1' : 'el ejemplo'}.`)
      const anio = new Date().getFullYear()
      store.clear()
      for (const ficha of fichas) {
        const socio = aVista(ficha, anio)
        const data = await parseData({ id: socio.slug, data: socio })
        store.set({ id: socio.slug, data })
      }
    }
  }
}

export const collections = {
  socios: defineCollection({ loader: loaderFichas(), schema: socioSchema })
}
