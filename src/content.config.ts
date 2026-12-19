import { defineCollection } from 'astro:content'
import { glob, type Loader } from 'astro/loaders'
import { EN_PRODUCCION } from './config'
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

/**
 * Loader de las notas: el `glob` de siempre y, en producción, saca los borradores del store.
 * Así un borrador ni entra a la colección y su imagen no se importa (no llega a dist/_astro).
 */
function loaderBlog(): Loader {
  const base = glob({ pattern: '*.md', base: './src/content/blog' })
  return {
    name: 'blog',
    load: async (contexto) => {
      await base.load(contexto)
      if (!EN_PRODUCCION) return
      for (const [id, entrada] of [...contexto.store.entries()]) {
        if (entrada.data.borrador === true) contexto.store.delete(id)
      }
    }
  }
}

export const collections = {
  socios: defineCollection({ loader: loaderFichas(), schema: socioSchema }),
  /** Notas del blog: `src/content/blog/<id>.md`, el nombre del archivo es la URL. */
  blog: defineCollection({
    loader: loaderBlog(),
    schema: ({ image }) => esquemaNota(image)
  })
}
