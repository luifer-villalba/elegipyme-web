import type { Motor } from './motor'

export const MIN_LETRAS = 2
export const MAX_SUGERENCIAS = 6

export interface Sugerencia {
  slug: string
  nombre: string
  /** "Rubro · Ciudad", sin las partes que falten. */
  detalle: string
}

/**
 * Las primeras pymes para lo que la persona va escribiendo. Primero lo que
 * trae la búsqueda tal cual; después, la última palabra como pedazo ("joy" →
 * "joyas"). Solo acá: en /buscar, "aro" sigue sin traer Aromita.
 */
export function sugerenciasDe(motor: Motor, texto: string, max = MAX_SUGERENCIAS): Sugerencia[] {
  const limpio = texto.trim()
  if (limpio.length < MIN_LETRAS) return []
  const partes = limpio.split(/\s+/)
  const ultima = partes.pop() ?? ''
  const consultas = [limpio, ...motor.completar(ultima).map((p) => [...partes, p].join(' '))]
  const lista: Sugerencia[] = []
  const vistos = new Set<string>()
  for (const consulta of consultas) {
    for (const hit of motor.buscar(consulta).resultados) {
      if (lista.length >= max) return lista
      if (vistos.has(hit.id)) continue
      const d = motor.documento(hit.id)
      if (!d) continue
      vistos.add(hit.id)
      lista.push({ slug: d.id, nombre: d.nombre, detalle: [d.rubro, d.ciudad].filter(Boolean).join(' · ') })
    }
  }
  return lista
}
