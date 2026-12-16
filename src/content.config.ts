import { defineCollection } from 'astro:content'
import type { Loader } from 'astro/loaders'
import { cargarSocios } from './lib/cargar'
import { socioSchema } from './lib/socio'

/** Loader del Content Layer: la planilla (o el CSV de ejemplo) validada con Zod. */
function loaderSocios(): Loader {
  return {
    name: 'socios-csv',
    load: async ({ store, logger, parseData }) => {
      const { socios, avisos, fuente } = await cargarSocios()
      logger.info(`${socios.length} socios desde ${fuente === 'planilla' ? 'la planilla' : 'el CSV de ejemplo'}.`)
      for (const aviso of avisos) logger.warn(aviso)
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
