/**
 * Contador público (EP-080): lo cuenta el build, sin las fichas de muestra.
 * Lo usan el inicio y /prensa. Puro: lo usan los tests.
 */
import type { Socio } from './ficha/vista'
import { slugCiudad } from './ciudades'

export interface Cuenta {
  pymes: number
  socias: number
  ciudades: number
  rubros: number
}

export function contarDirectorio(socios: Socio[]): Cuenta {
  const reales = socios.filter((s) => !s.muestra)
  return {
    pymes: reales.length,
    socias: reales.filter((s) => s.socia).length,
    ciudades: new Set(reales.map(slugCiudad).filter(Boolean)).size,
    rubros: new Set(reales.map((s) => s.rubro)).size
  }
}

/** "1 pyme", "3 pymes". */
export const plural = (n: number, una: string, varias: string): string => `${n} ${n === 1 ? una : varias}`

/** La volanta del inicio: si todas son socias, lo dice; si no, cuántas lo son. */
export function volantaInicio(c: Cuenta): string {
  if (c.socias === c.pymes) return `${plural(c.pymes, 'pyme socia', 'pymes socias')} de Asomipymes`
  if (c.socias === 0) return plural(c.pymes, 'pyme', 'pymes')
  return `${plural(c.pymes, 'pyme', 'pymes')}, ${c.socias} de Asomipymes`
}
