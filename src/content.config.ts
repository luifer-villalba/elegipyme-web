import { defineCollection } from 'astro:content'
import type { Loader } from 'astro/loaders'
import { cargarSocios } from './lib/cargar'
import { socioSchema } from './lib/ficha/vista'

/** Loader del Content Layer: las fichas armadas para las páginas, validadas con Zod. */
function loaderSocios(): Loader {
  return {
    name: 'socios-fichas',
    load: async ({ store, logger, parseData }) => {
      const { socios } = await cargarSocios()
      logger.info(`${socios.length} fichas de ejemplo.`)
      store.clear()
      for (const socio of socios) {
        const data = await parseData({ id: socio.slug, data: socio })
        store.set({ id: socio.slug, data })
      }
    }
  }
}

export const collections = {
  socios: defineCollection({ loader: loaderSocios(), schema: socioSchema })
}
