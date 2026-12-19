import { describe, expect, it } from 'vitest'
import { ciudadesConSocios, ciudadesDelRubro, MINIMO_CIUDAD } from '../src/lib/ciudades'
import type { Ficha, FichaGuardada } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'

let n = 0
/** Ficha mínima con ciudad y rubro. */
function socio(ciudad: string | undefined, rubro = 'alimentos', { muestra = false } = {}) {
  n += 1
  const slug = `pyme-${n}`
  const datos: Partial<Ficha> = { nombre: `Pyme ${n}`, rubro, ...(ciudad === undefined ? {} : { ciudad }) }
  const f = { id: slug, slug, socia: false, verificada: false, nivel: null, datos } as FichaGuardada
  return aVista(f, 2026, { muestra })
}

describe('ciudadesConSocios', () => {
  it('sin pymes, o sin ninguna ciudad con 3, no hay ciudades', () => {
    expect(ciudadesConSocios([])).toEqual([])
    expect(ciudadesConSocios([socio('Luque'), socio('Luque'), socio('Itá')])).toEqual([])
  })

  it('el umbral es 3', () => {
    expect(MINIMO_CIUDAD).toBe(3)
  })

  it('variantes de la misma ciudad cuentan como una, con la escritura más usada', () => {
    const r = ciudadesConSocios([socio('Asuncion'), socio('Asunción'), socio(' asunción '), socio('Asunción')])
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ slug: 'asuncion', nombre: 'Asunción', cantidad: 4 })
  })

  it('ciudad con 2 pymes no aparece', () => {
    const r = ciudadesConSocios([socio('Luque'), socio('Luque'), socio('Itá'), socio('Itá'), socio('Itá')])
    expect(r.map((c) => c.slug)).toEqual(['ita'])
  })

  it('ficha sin ciudad, con ciudad vacía o de muestra no cuenta', () => {
    const r = ciudadesConSocios([
      socio(undefined),
      socio('  '),
      socio('Areguá'),
      socio('Areguá'),
      socio('Areguá', 'alimentos', { muestra: true })
    ])
    expect(r).toEqual([])
  })

  it('en rubros solo los que tienen 3 o más dentro de la ciudad', () => {
    const r = ciudadesConSocios([
      socio('Luque', 'alimentos'),
      socio('Luque', 'alimentos'),
      socio('Luque', 'alimentos'),
      socio('Luque', 'joyas'),
      socio('Luque', 'joyas')
    ])
    expect(r).toHaveLength(1)
    expect(r[0].cantidad).toBe(5)
    expect(r[0].rubros.map((x) => [x.slug, x.cantidad])).toEqual([['alimentos', 3]])
    expect(r[0].rubros[0].nombre).toBeTruthy()
  })

  it('orden: más pymes primero, empate por nombre', () => {
    const r = ciudadesConSocios([
      ...['Luque', 'Luque', 'Luque'].map((c) => socio(c)),
      ...['Itá', 'Itá', 'Itá'].map((c) => socio(c)),
      ...['Asunción', 'Asunción', 'Asunción', 'Asunción'].map((c) => socio(c))
    ])
    expect(r.map((c) => c.nombre)).toEqual(['Asunción', 'Itá', 'Luque'])
  })
})

describe('ciudadesDelRubro', () => {
  const tres = (ciudad: string, rubro: string) => [socio(ciudad, rubro), socio(ciudad, rubro), socio(ciudad, rubro)]

  it('solo las ciudades donde el rubro tiene página, con la cantidad del rubro', () => {
    const ciudades = ciudadesConSocios([
      ...tres('Luque', 'joyas'),
      socio('Luque', 'joyas'),
      ...tres('Luque', 'alimentos'),
      ...tres('Itá', 'alimentos'),
      socio('Itá', 'joyas')
    ])
    expect(ciudadesDelRubro(ciudades, 'joyas')).toEqual([{ slug: 'luque', nombre: 'Luque', cantidad: 4 }])
  })

  it('orden: más pymes del rubro primero, empate por nombre', () => {
    const ciudades = ciudadesConSocios([
      ...tres('Luque', 'alimentos'),
      ...tres('Itá', 'alimentos'),
      ...tres('Asunción', 'alimentos'),
      socio('Asunción', 'alimentos'),
      ...tres('Luque', 'joyas'),
      ...tres('Luque', 'ropa')
    ])
    expect(ciudadesDelRubro(ciudades, 'alimentos').map((c) => [c.nombre, c.cantidad])).toEqual([
      ['Asunción', 4],
      ['Itá', 3],
      ['Luque', 3]
    ])
  })

  it('sin ciudades o sin el rubro, vacío', () => {
    expect(ciudadesDelRubro([], 'joyas')).toEqual([])
    expect(ciudadesDelRubro(ciudadesConSocios(tres('Luque', 'alimentos')), 'joyas')).toEqual([])
  })
})
