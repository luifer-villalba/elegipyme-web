/**
 * El blog: notas en Markdown dentro de `src/content/blog/` (spec de la parte 7).
 * Las funciones son puras para probarlas sin Astro; solo `notasDelBlog` lee la colección.
 */
import { getCollection } from 'astro:content'
import { z } from 'astro/zod'
import { EN_PRODUCCION } from '../config'

/** El nombre del archivo es la URL: solo minúsculas, números y guiones. */
export const ID_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** La fecha se escribe AAAA-MM-DD, sin hora. */
const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/

/**
 * La fecha de la nota, solo `AAAA-MM-DD`. El YAML del frontmatter ya la convierte en Date
 * (medianoche UTC); con hora y zona caería en otro día, así que se rechaza todo lo que no
 * sea medianoche UTC. Como texto (los tests), tiene que ser un día que exista.
 */
const esquemaFecha = z.union([z.date(), z.string()]).transform((valor, ctx) => {
  const fecha = typeof valor !== 'string' ? valor : FECHA_VALIDA.test(valor) ? new Date(`${valor}T00:00:00Z`) : null
  const iso = fecha && !Number.isNaN(fecha.getTime()) ? fecha.toISOString() : ''
  const valida = iso.endsWith('T00:00:00.000Z') && (typeof valor !== 'string' || iso.startsWith(valor))
  if (!fecha || !valida) {
    ctx.addIssue({ code: 'custom', message: 'Escribí la fecha como AAAA-MM-DD, sin hora.' })
    return z.NEVER
  }
  return fecha
})

/**
 * Frontmatter de una nota. Recibe el helper `image` de Astro (en los tests, uno falso).
 * `.strict()`: un campo mal escrito frena el build.
 */
export function esquemaNota<I extends z.ZodType>(image: () => I) {
  return z
    .object({
      titulo: z.string().trim().min(10).max(90),
      bajada: z.string().trim().min(40).max(200),
      fecha: esquemaFecha,
      imagen: image().optional(),
      imagenAlt: z.string().trim().min(1).optional(),
      borrador: z.boolean().default(false)
    })
    .strict()
    .refine((d) => d.imagen === undefined || d.imagenAlt !== undefined, {
      message: 'Si la nota tiene imagen, escribí su imagenAlt.',
      path: ['imagenAlt']
    })
}

export interface DatosNota<I = unknown> {
  titulo: string
  bajada: string
  fecha: Date
  imagen?: I
  imagenAlt?: string
  borrador: boolean
}

export interface Nota<I = unknown> {
  id: string
  data: DatosNota<I>
}

/** La más nueva primero; si empatan en fecha, por id. */
export function ordenar<N extends Nota>(notas: readonly N[]): N[] {
  return [...notas].sort((a, b) => b.data.fecha.getTime() - a.data.fecha.getTime() || a.id.localeCompare(b.id))
}

/** Las que se arman como página: en producción, sin borradores. */
export function notasVisibles<N extends Nota>(notas: readonly N[], { produccion }: { produccion: boolean }): N[] {
  return ordenar(produccion ? notas.filter((n) => !n.data.borrador) : notas)
}

/** Las que van a la lista pública, el pie, el sitemap y llms.txt: nunca borradores. */
export function notasPublicadas<N extends Nota>(notas: readonly N[]): N[] {
  return ordenar(notas.filter((n) => !n.data.borrador))
}

/** Lee la colección `blog` y devuelve las notas visibles y las publicadas. */
export async function notasDelBlog() {
  const notas = await getCollection('blog')
  return { visibles: notasVisibles(notas, { produccion: EN_PRODUCCION }), publicadas: notasPublicadas(notas) }
}
