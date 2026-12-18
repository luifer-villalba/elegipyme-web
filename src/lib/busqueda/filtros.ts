/**
 * Filtros de /buscar (EP-062, D-036). Sin imports de Node: lo usa la isla del navegador.
 */
import { llegaA, normalizarCiudad } from '../ficha/cobertura'
import type { DocBusqueda } from './campos'

export const MARCAS = [
  { clave: 'empresas', texto: 'Vende a empresas' },
  { clave: 'factura', texto: 'Emite factura' },
  { clave: 'mayor', texto: 'Vende por mayor' }
] as const

export type Marca = (typeof MARCAS)[number]['clave']

/** ¿La pyme llega a esa ciudad? Con cobertura cargada, según ella; si no, solo a su propia ciudad. */
export function llega(d: DocBusqueda, ciudad: string): boolean {
  if (d.cobertura) return llegaA(d.cobertura, d.ciudad || undefined, ciudad)
  return d.ciudad !== '' && normalizarCiudad(d.ciudad) === normalizarCiudad(ciudad)
}

/** Las ciudades de los resultados, cada una con cuántas pymes del resultado llegan ahí. */
export function opcionesLlega(docs: DocBusqueda[]): Map<string, number> {
  const ciudades = new Map<string, string>()
  for (const d of docs)
    if (d.ciudad && !ciudades.has(normalizarCiudad(d.ciudad))) ciudades.set(normalizarCiudad(d.ciudad), d.ciudad)
  return new Map([...ciudades.values()].map((c) => [c, docs.filter((d) => llega(d, c)).length]))
}

/** Cuántas pymes del resultado tienen cada marca. */
export function cuentaMarcas(docs: DocBusqueda[]): Record<Marca, number> {
  const cuenta = { empresas: 0, factura: 0, mayor: 0 }
  for (const d of docs) for (const { clave } of MARCAS) if (d[clave]) cuenta[clave]++
  return cuenta
}

export interface Filtro {
  rubro?: string
  ciudad?: string
  marcas?: ReadonlySet<Marca>
}

export function filtrar(docs: DocBusqueda[], f: Filtro): DocBusqueda[] {
  return docs.filter(
    (d) =>
      (!f.rubro || d.rubro === f.rubro) &&
      (!f.ciudad || llega(d, f.ciudad)) &&
      [...(f.marcas ?? [])].every((m) => d[m] === true)
  )
}
