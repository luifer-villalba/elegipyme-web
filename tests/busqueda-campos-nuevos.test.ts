import { describe, expect, it } from 'vitest'
import sinonimos from '../src/data/sinonimos.json'
import muestra from '../src/data/fichas-muestra.json'
import { aDocumento, type DocBusqueda } from '../src/lib/busqueda/documento'
import { crearMotor } from '../src/lib/busqueda/motor'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'

const base = fichaGuardadaSchema.parse((muestra as FichaGuardada[])[0])
const socio = (cambios: Partial<FichaGuardada['datos']>, slug = base.slug) =>
  aVista({ ...base, slug, datos: { ...base.datos, ...cambios } }, 2026)

describe('EP-037: campos nuevos en el buscador', () => {
  it('indexa lo más pedido, los precios, las certificaciones y los rubros secundarios', () => {
    const d = aDocumento(
      socio({
        masPedido: ['Chipa guazú'],
        precios: [{ que: 'Sopa paraguaya', desde: 15000 }],
        certificaciones: ['Registro sanitario INAN'],
        rubrosSecundarios: ['gastronomia']
      })
    )
    expect(d.extra).toContain('Chipa guazú')
    expect(d.extra).toContain('Sopa paraguaya')
    expect(d.extra).toContain('Registro sanitario INAN')
    expect(d.extra).toMatch(/gastronom/i)
    const motor = crearMotor([d], sinonimos)
    expect(motor.buscar('guazu').resultados.map((r) => r.id)).toEqual([d.id])
    expect(motor.buscar('inan').resultados.map((r) => r.id)).toEqual([d.id])
  })

  it('no indexa lo que la pyme busca comprar', () => {
    const d = aDocumento(socio({ busca: ['Harina de mandioca al por mayor'] }))
    expect(JSON.stringify(d)).not.toContain('Harina de mandioca')
    expect(crearMotor([d], sinonimos).buscar('mandioca').resultados).toEqual([])
  })

  it('a igual relevancia sale primero la ficha más completa (D-009)', () => {
    const doc = (id: string, completitud: number): DocBusqueda => ({
      ...aDocumento(socio({}, id)),
      id,
      completitud
    })
    const motor = crearMotor([doc('aaa', 1), doc('bbb', 3), doc('ccc', 2)], sinonimos)
    const ids = motor.buscar(base.datos.productos?.[0] ?? base.datos.nombre).resultados.map((r) => r.id)
    expect(ids).toEqual(['bbb', 'ccc', 'aaa'])
  })

  it('completitud sale del nivel guardado de la ficha', () => {
    const con = (nivel: FichaGuardada['nivel']) => aDocumento(aVista({ ...base, nivel }, 2026)).completitud
    expect([con('destacable'), con('completa'), con('lista'), con(null)]).toEqual([3, 2, 1, 0])
  })
})
