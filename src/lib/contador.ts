/**
 * Contador público (EP-080): lo cuenta el build, sin las fichas de muestra.
 * Lo usan el inicio y /prensa. Puro: lo usan los tests.
 */
import type { Socio } from './ficha/vista'
import { slugCiudad } from './ciudades'

/** Con menos pymes el porcentaje no dice nada (D-046). */
export const MINIMO_FACTURA = 10
/** Por debajo de esto, "casi todas" sería mentira (D-046). */
export const PORCENTAJE_FACTURA = 0.8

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

export interface CuentaFactura {
  dan: number
  total: number
}

/** Cuántas dan factura. El total son todas las reales, con dato o sin dato: una sin dato cuenta en contra. */
export function contarFactura(socios: Socio[]): CuentaFactura {
  const reales = socios.filter((s) => !s.muestra)
  return { dan: reales.filter((s) => s.ficha.factura === true).length, total: reales.length }
}

/** "Casi todas dan factura: 12 de 14". Sin texto si son pocas o no llegan al porcentaje. */
export function textoFactura(c: CuentaFactura): string | undefined {
  if (c.total < MINIMO_FACTURA || c.dan / c.total < PORCENTAJE_FACTURA) return undefined
  if (c.dan === c.total) return `Todas dan factura: ${c.total} de ${c.total}`
  return `Casi todas dan factura: ${c.dan} de ${c.total}`
}
