import type { Motor } from './motor'

export const MIN_LETRAS = 2
export const MAX_SUGERENCIAS = 6

export interface Sugerencia {
  slug: string
  nombre: string
  /** "Rubro · Ciudad", sin las partes que falten. */
  detalle: string
}

/** Las primeras pymes para lo que la persona va escribiendo. */
export function sugerenciasDe(motor: Motor, texto: string, max = MAX_SUGERENCIAS): Sugerencia[] {
  const limpio = texto.trim()
  if (limpio.length < MIN_LETRAS) return []
  const lista: Sugerencia[] = []
  for (const hit of motor.buscar(limpio).resultados) {
    const d = motor.documento(hit.id)
    if (!d) continue
    lista.push({ slug: d.id, nombre: d.nombre, detalle: [d.rubro, d.ciudad].filter(Boolean).join(' · ') })
    if (lista.length >= max) break
  }
  return lista
}
