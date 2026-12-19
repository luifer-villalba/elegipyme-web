import { describe, expect, it } from 'vitest'
import { contarDirectorio, contarFactura, textoFactura, volantaInicio } from '../src/lib/contador'
import type { Socio } from '../src/lib/ficha/vista'

const socio = (slug: string, x: Partial<Omit<Socio, 'ficha'>> & { ficha?: Partial<Socio['ficha']> } = {}) =>
  ({ slug, nombre: slug, rubro: 'alimentos', socia: true, muestra: false, ficha: {}, ...x }) as unknown as Socio

describe('contador público', () => {
  it('cuenta pymes, socias, ciudades y rubros sin las de muestra', () => {
    const c = contarDirectorio([
      socio('a', { ciudad: 'Asunción' }),
      socio('b', { ciudad: 'Asuncion', rubro: 'ropa', socia: false }),
      socio('c'),
      socio('d', { ciudad: 'Luque', rubro: 'joyas', muestra: true })
    ])
    expect(c).toEqual({ pymes: 3, socias: 2, ciudades: 1, rubros: 2 })
  })

  it('la volanta dice socias solo cuando lo son', () => {
    expect(volantaInicio({ pymes: 200, socias: 200, ciudades: 1, rubros: 1 })).toBe('200 pymes socias de Asomipymes')
    expect(volantaInicio({ pymes: 1, socias: 1, ciudades: 1, rubros: 1 })).toBe('1 pyme socia de Asomipymes')
    expect(volantaInicio({ pymes: 210, socias: 200, ciudades: 1, rubros: 1 })).toBe('210 pymes, 200 de Asomipymes')
    expect(volantaInicio({ pymes: 3, socias: 0, ciudades: 1, rubros: 1 })).toBe('3 pymes')
  })

  it('contarFactura ignora las de muestra y cuenta las sin dato en el total', () => {
    const c = contarFactura([
      socio('a', { ficha: { factura: true } }),
      socio('b', { ficha: { factura: false } }),
      socio('c'),
      socio('d', { muestra: true, ficha: { factura: true } })
    ])
    expect(c).toEqual({ dan: 1, total: 3 })
  })

  it('textoFactura sale solo con 10 o más pymes y al menos el 80 %', () => {
    expect(textoFactura({ dan: 9, total: 9 })).toBeUndefined()
    expect(textoFactura({ dan: 79, total: 100 })).toBeUndefined()
    expect(textoFactura({ dan: 80, total: 100 })).toBe('Casi todas dan factura: 80 de 100')
    expect(textoFactura({ dan: 12, total: 12 })).toBe('Todas dan factura: 12 de 12')
  })
})
