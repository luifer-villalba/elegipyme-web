import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SLUGS_RESERVADOS } from '../src/config'
import { CSV_EJEMPLO } from '../src/lib/cargar'
import { parsearCsv } from '../src/lib/csv'
import { cargarFilas, filaASocio } from '../src/lib/socio'
import { slugificar } from '../src/lib/texto'

const filas = parsearCsv(readFileSync(CSV_EJEMPLO, 'utf8'))
const { socios, avisos } = cargarFilas(filas)

describe('carga del CSV de ejemplo', () => {
  it('lee las 200 filas y publica todas (ninguna está Rechazada)', () => {
    expect(filas).toHaveLength(200)
    expect(socios).toHaveLength(200)
  })

  it('los slugs son únicos y ninguno está reservado', () => {
    const slugs = socios.map((s) => s.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const r of SLUGS_RESERVADOS) expect(slugs).not.toContain(r)
  })

  it('un nombre repetido suma la ciudad al slug y lo avisa', () => {
    expect(socios.filter((s) => s.slug.startsWith('nutri-fitness-py'))).toHaveLength(2)
    expect(avisos.some((a) => a.includes('nutri-fitness-py'))).toBe(true)
  })

  it('nunca lee RUC, Contacto, Notas ni Fuente', () => {
    const conPrivados = { ...filas[0], RUC: '80000000-1', Contacto: 'Juana', Notas: 'privado', Fuente: 'PDF' }
    const [s] = cargarFilas([conPrivados]).socios
    const json = JSON.stringify(s)
    for (const v of ['80000000-1', 'Juana', 'privado', 'PDF']) expect(json).not.toContain(v)
  })

  it('la descripción de relleno queda vacía', () => {
    const fito = socios.find((s) => s.nombre === 'Fito Green')
    expect(fito?.descripcion).toBeUndefined()
  })
})

describe('estado', () => {
  const base = filas[0]
  it('no publica las Rechazadas', () => {
    expect(cargarFilas([{ ...base, Estado: 'Rechazado' }]).socios).toHaveLength(0)
  })
  it('con soloAprobadas publica solo las Aprobadas', () => {
    expect(cargarFilas([{ ...base, Estado: 'Por verificar' }], true).socios).toHaveLength(0)
    expect(cargarFilas([{ ...base, Estado: 'Aprobado' }], true).socios).toHaveLength(1)
  })
})

describe('slugs', () => {
  it('sin tildes, en minúsculas y con guiones', () => {
    expect(slugificar('Mandi’o Pizza')).toBe('mandi-o-pizza')
    expect(slugificar('BC&A Abogados & Consultores E.A.')).toBe('bc-y-a-abogados-y-consultores-e-a')
    expect(slugificar('Panadería Asunción')).toBe('panaderia-asuncion')
  })
  it('un slug reservado frena la carga', () => {
    expect(() => cargarFilas([{ ...filas[0], Nombre: 'Buscar' }])).toThrow(/reservado/)
  })
  it('la columna Slug manda sobre el nombre', () => {
    const [s] = cargarFilas([{ ...filas[0], Slug: 'digital-mkt' }]).socios
    expect(s.slug).toBe('digital-mkt')
  })
})

describe('emojis', () => {
  it('se sacan de los textos de la planilla', () => {
    const s = filaASocio({ Nombre: 'Prueba ✨', Rubro: 'Alimentos', Descripción: 'Cocido 🇵🇾 Aroma y sabor ✨👍🏽' }, [])
    expect(s.nombre).toBe('Prueba')
    expect(s.descripcion).toBe('Cocido Aroma y sabor')
  })
})
