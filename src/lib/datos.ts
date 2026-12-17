/** Acceso a la colección desde las páginas, ordenado y tipado. */
import { getCollection } from 'astro:content'
import { RUBROS } from '../data/rubros'
import type { Socio } from './ficha/vista'

export async function todosLosSocios(): Promise<Socio[]> {
  const entradas = await getCollection('socios')
  return entradas.map((e) => e.data).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/** Rubros con al menos un socio, en el orden de src/data/rubros.ts. */
export function rubrosConSocios(socios: Socio[]) {
  return RUBROS.map((r) => ({ ...r, cantidad: socios.filter((s) => s.rubro === r.slug).length })).filter(
    (r) => r.cantidad > 0
  )
}
