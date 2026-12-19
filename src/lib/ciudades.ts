/**
 * Ciudades con pymes: agrupa las fichas por ciudad para las páginas
 * /ciudad/<ciudad> y /ciudad/<ciudad>/<rubro>. Puro: lo usan las páginas,
 * el sitemap, llms.txt y los tests.
 */
import { RUBROS } from '../data/rubros'
import type { Socio } from './ficha/vista'
import { slugificar } from './texto'

/** Pymes mínimas para que exista la página de una ciudad (y la de un rubro en una ciudad). */
export const MINIMO_CIUDAD = 3

export interface RubroEnCiudad {
  slug: string
  nombre: string
  cantidad: number
}

export interface Ciudad {
  slug: string
  nombre: string
  cantidad: number
  rubros: RubroEnCiudad[]
}

const porCantidadYNombre = (a: { cantidad: number; nombre: string }, b: { cantidad: number; nombre: string }) =>
  b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, 'es')

/** Slug de la ciudad de una ficha, o vacío si no tiene. */
export function slugCiudad(socio: Socio): string {
  return slugificar(socio.ciudad?.trim() ?? '')
}

/**
 * Ciudades con al menos MINIMO_CIUDAD pymes. Las escrituras que dan el mismo
 * slug ("Asuncion", "Asunción") son una sola ciudad, con el nombre más usado.
 * Sin muestras ni fichas sin ciudad. Más pymes primero, empate por nombre.
 */
export function ciudadesConSocios(socios: Socio[]): Ciudad[] {
  const grupos = new Map<string, { escrituras: Map<string, number>; rubros: Map<string, number>; cantidad: number }>()
  for (const s of socios) {
    if (s.muestra) continue
    const escritura = s.ciudad?.trim() ?? ''
    const slug = slugificar(escritura)
    if (!slug) continue
    const g = grupos.get(slug) ?? { escrituras: new Map(), rubros: new Map(), cantidad: 0 }
    g.cantidad += 1
    g.escrituras.set(escritura, (g.escrituras.get(escritura) ?? 0) + 1)
    g.rubros.set(s.rubro, (g.rubros.get(s.rubro) ?? 0) + 1)
    grupos.set(slug, g)
  }

  const ciudades: Ciudad[] = []
  for (const [slug, g] of grupos) {
    if (g.cantidad < MINIMO_CIUDAD) continue
    // Map conserva el orden de llegada: en un empate gana la primera escritura.
    let nombre = ''
    let maximo = 0
    for (const [escritura, veces] of g.escrituras) {
      if (veces > maximo) {
        nombre = escritura
        maximo = veces
      }
    }
    const rubros = RUBROS.map((r) => ({ slug: r.slug, nombre: r.nombre, cantidad: g.rubros.get(r.slug) ?? 0 }))
      .filter((r) => r.cantidad >= MINIMO_CIUDAD)
      .sort(porCantidadYNombre)
    ciudades.push({ slug, nombre, cantidad: g.cantidad, rubros })
  }
  return ciudades.sort(porCantidadYNombre)
}

export interface CiudadDelRubro {
  slug: string
  nombre: string
  cantidad: number
}

/**
 * Ciudades donde un rubro tiene página propia (/ciudad/<ciudad>/<rubro>), con
 * la cantidad de pymes del rubro en cada una. Más pymes primero, empate por nombre.
 */
export function ciudadesDelRubro(ciudades: Ciudad[], rubroSlug: string): CiudadDelRubro[] {
  const lista: CiudadDelRubro[] = []
  for (const c of ciudades) {
    const r = c.rubros.find((x) => x.slug === rubroSlug)
    if (r) lista.push({ slug: c.slug, nombre: c.nombre, cantidad: r.cantidad })
  }
  return lista.sort(porCantidadYNombre)
}
