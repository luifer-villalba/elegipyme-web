import { describe, expect, it } from 'vitest'
import type { DocBusqueda } from '../src/lib/busqueda/campos'
import { cuentaMarcas, filtrar, llega, opcionesLlega } from '../src/lib/busqueda/filtros'

const doc = (id: string, extra: Partial<DocBusqueda> = {}): DocBusqueda => ({
  id,
  nombre: id,
  servicios: '',
  especialidad: '',
  descripcion: '',
  rubro: 'Alimentos',
  rubroSlug: 'alimentos',
  ciudad: '',
  whatsapp: '',
  logo: '',
  iniciales: 'X',
  avatar: '',
  socia: false,
  extra: '',
  productos: [],
  lineas: [],
  completitud: 0,
  ...extra
})

describe('filtros de /buscar', () => {
  it('sin cobertura, llega solo a su ciudad, sin importar tildes ni mayúsculas', () => {
    expect(llega(doc('a', { ciudad: 'San Lorenzo' }), 'san lorénzo')).toBe(true)
    expect(llega(doc('a', { ciudad: 'San Lorenzo' }), 'Luque')).toBe(false)
    expect(llega(doc('a'), 'Luque')).toBe(false)
  })

  it('con cobertura, llega a donde dice', () => {
    expect(llega(doc('a', { ciudad: 'Asunción', cobertura: { tipo: 'pais' } }), 'Encarnación')).toBe(true)
    expect(llega(doc('a', { ciudad: 'Asunción', cobertura: { tipo: 'central' } }), 'Luque')).toBe(true)
    expect(llega(doc('a', { ciudad: 'Asunción', cobertura: { tipo: 'central' } }), 'Encarnación')).toBe(false)
    expect(llega(doc('a', { cobertura: { tipo: 'ciudades', ciudades: ['Itauguá'] } }), 'itaugua')).toBe(true)
  })

  it('las opciones de ciudad cuentan las pymes que llegan, no solo las que están ahí', () => {
    const docs = [
      doc('a', { ciudad: 'Luque' }),
      doc('b', { ciudad: 'Asunción', cobertura: { tipo: 'pais' } }),
      doc('c', { ciudad: 'luque' })
    ]
    expect(opcionesLlega(docs)).toEqual(
      new Map([
        ['Luque', 3],
        ['Asunción', 1]
      ])
    )
  })

  it('las marcas se combinan: tiene que cumplir todas', () => {
    const docs = [doc('a', { empresas: true, factura: true }), doc('b', { empresas: true }), doc('c')]
    expect(filtrar(docs, { marcas: new Set(['empresas']) }).map((d) => d.id)).toEqual(['a', 'b'])
    expect(filtrar(docs, { marcas: new Set(['empresas', 'factura']) }).map((d) => d.id)).toEqual(['a'])
    expect(filtrar(docs, {}).map((d) => d.id)).toEqual(['a', 'b', 'c'])
    expect(cuentaMarcas(docs)).toEqual({ empresas: 2, factura: 1, mayor: 0 })
  })

  it('rubro y ciudad se suman a las marcas', () => {
    const docs = [
      doc('a', { rubro: 'Ropa', ciudad: 'Luque', mayor: true }),
      doc('b', { ciudad: 'Luque', mayor: true }),
      doc('c', { ciudad: 'Areguá', mayor: true })
    ]
    expect(filtrar(docs, { rubro: 'Alimentos', ciudad: 'Luque', marcas: new Set(['mayor']) }).map((d) => d.id)).toEqual(
      ['b']
    )
  })
})
