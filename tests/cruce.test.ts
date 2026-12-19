import { describe, expect, it } from 'vitest'
import sinonimos from '../src/data/sinonimos.json'
import { cruzar, loQueCompran, MAX_VENDEDORES } from '../src/lib/busqueda/cruce'
import type { Ficha, FichaGuardada } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'

/** Ficha mínima (nombre y rubro) con lo que se le agregue. */
function socio(slug: string, datos: Partial<Ficha> = {}, muestra = false) {
  const f = {
    id: slug,
    slug,
    socia: false,
    verificada: false,
    nivel: null,
    datos: { nombre: slug, rubro: 'alimentos', ...datos }
  } as FichaGuardada
  return aVista(f, 2026, { muestra })
}

const vendedores = (m: ReturnType<typeof cruzar>, slug: string) =>
  (m.get(slug) ?? []).map((c) => [c.busca, c.vendedores.map((v) => v.slug)])

describe('cruce pyme a pyme', () => {
  it('encuentra a la pyme que vende lo que otra busca', () => {
    const m = cruzar(
      [
        socio('panaderia', { busca: ['Uniformes'] }),
        socio('confecciones', { rubro: 'ropa', productos: ['Uniformes escolares', 'Ropa de trabajo'] }),
        socio('ferreteria', { rubro: 'construccion', productos: ['Clavos'] })
      ],
      sinonimos
    )
    expect(vendedores(m, 'panaderia')).toEqual([['Uniformes', ['confecciones']]])
    expect(m.has('confecciones')).toBe(false)
  })

  it('no se cruza consigo misma', () => {
    const m = cruzar([socio('panaderia', { busca: ['Chipa'], productos: ['Chipa'] })], sinonimos)
    expect(vendedores(m, 'panaderia')).toEqual([['Chipa', []]])
  })

  it('las de muestra no se mezclan con las reales', () => {
    const m = cruzar(
      [
        socio('real', { busca: ['Chipa'] }),
        socio('muestra-a', { busca: ['Chipa'] }, true),
        socio('muestra-b', { productos: ['Chipa'] }, true),
        socio('real-b', { productos: ['Chipa'] })
      ],
      sinonimos
    )
    expect(vendedores(m, 'real')).toEqual([['Chipa', ['real-b']]])
    expect(vendedores(m, 'muestra-a')).toEqual([['Chipa', ['muestra-b']]])
  })

  it('si solo hay coincidencias parciales, no muestra a nadie', () => {
    const m = cruzar(
      [socio('panaderia', { busca: ['Cajas para tortas'] }), socio('cartonera', { productos: ['Cajas de cartón'] })],
      sinonimos
    )
    expect(vendedores(m, 'panaderia')).toEqual([['Cajas para tortas', []]])
  })

  it(`muestra como mucho ${MAX_VENDEDORES} por cosa buscada`, () => {
    const otras = ['a', 'b', 'c', 'd', 'e'].map((x) => socio(`chiperia-${x}`, { productos: ['Chipa'] }))
    const m = cruzar([socio('kiosco', { busca: ['Chipa'] }), ...otras], sinonimos)
    expect(m.get('kiosco')?.[0]?.vendedores).toHaveLength(MAX_VENDEDORES)
  })

  it('sin nadie que busque, no hay cruces', () => {
    expect(cruzar([socio('a', { productos: ['Chipa'] })], sinonimos).size).toBe(0)
  })
})

describe('lo que compran las pymes', () => {
  it('lista solo las que cargaron lo que buscan, con su ciudad', () => {
    const lista = loQueCompran([
      socio('a', { busca: ['Chipa'], ciudad: 'Luque' }),
      socio('b', { productos: ['Chipa'] }),
      socio('c', { busca: [] })
    ])
    expect(lista).toEqual([{ slug: 'a', nombre: 'a', rubro: 'alimentos', ciudad: 'Luque', busca: ['Chipa'] }])
  })
})
