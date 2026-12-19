import { describe, expect, it } from 'vitest'
import { cssRubros, RUBROS } from '../src/data/rubros'

describe('cssRubros', () => {
  const reglas = cssRubros().split('\n')

  it('una regla por rubro', () => {
    expect(reglas).toHaveLength(RUBROS.length)
  })

  it('cada regla trae el color y el claro de su rubro', () => {
    for (const r of RUBROS) {
      expect(reglas).toContain(`.rubro-${r.slug}{--rubro:${r.color};--rubro-claro:${r.claro}}`)
    }
  })

  it('los slugs sirven como clase de CSS', () => {
    const malos = RUBROS.map((r) => r.slug).filter((s) => !/^[a-z0-9-]+$/.test(s))
    expect(malos).toEqual([])
  })
})
