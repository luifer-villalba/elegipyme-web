import { describe, expect, it } from 'vitest'
import { CIUDADES, CIUDADES_CENTRAL } from '../src/data/ciudades'
import { llegaA, textoCobertura } from '../src/lib/ficha/cobertura'

describe('llegaA', () => {
  it('ciudad: solo la de la pyme, sin mirar tildes ni mayúsculas', () => {
    expect(llegaA({ tipo: 'ciudad' }, 'Luque', 'luque')).toBe(true)
    expect(llegaA({ tipo: 'ciudad' }, 'Asunción', 'ASUNCION')).toBe(true)
    expect(llegaA({ tipo: 'ciudad' }, 'Luque', 'San Lorenzo')).toBe(false)
    expect(llegaA({ tipo: 'ciudad' }, undefined, 'Luque')).toBe(false)
  })
  it('ciudades: está en la lista', () => {
    const c = { tipo: 'ciudades' as const, ciudades: ['Luque', 'San Lorenzo', 'Capiatá'] }
    expect(llegaA(c, 'Luque', 'capiata')).toBe(true)
    expect(llegaA(c, 'Luque', ' San  Lorenzo ')).toBe(true)
    expect(llegaA(c, 'Luque', 'Asunción')).toBe(false)
  })
  it('central: las ciudades de Central y Asunción', () => {
    expect(llegaA({ tipo: 'central' }, 'Luque', 'Asunción')).toBe(true)
    expect(llegaA({ tipo: 'central' }, 'Luque', 'nemby')).toBe(true)
    expect(llegaA({ tipo: 'central' }, 'Luque', 'Encarnación')).toBe(false)
  })
  it('país: siempre', () => {
    expect(llegaA({ tipo: 'pais' }, 'Luque', 'Fuerte Olimpo')).toBe(true)
  })
})

describe('textoCobertura', () => {
  it('textos exactos', () => {
    expect(textoCobertura({ tipo: 'ciudad' }, 'Luque')).toBe('Solo en Luque')
    expect(textoCobertura({ tipo: 'ciudades', ciudades: ['Luque', 'San Lorenzo', 'Capiatá'] }, 'Luque')).toBe(
      'Luque, San Lorenzo y Capiatá'
    )
    expect(textoCobertura({ tipo: 'ciudades', ciudades: ['Luque'] }, 'Luque')).toBe('Solo en Luque')
    expect(textoCobertura({ tipo: 'central' }, 'Luque')).toBe('Asunción y todo Central')
    expect(textoCobertura({ tipo: 'pais' }, undefined)).toBe('Todo el país')
  })
  it('solo en su ciudad pero sin ciudad cargada: no inventa nada', () => {
    expect(textoCobertura({ tipo: 'ciudad' }, undefined)).toBeUndefined()
  })
})

describe('ciudades', () => {
  it('Central incluye Asunción y está toda en el selector', () => {
    expect(CIUDADES_CENTRAL).toContain('Asunción')
    expect(CIUDADES_CENTRAL).toContain('Ñemby')
    for (const c of CIUDADES_CENTRAL) expect(CIUDADES).toContain(c)
  })
  it('el selector tiene las capitales de departamento, sin repetidas', () => {
    for (const c of ['Encarnación', 'Ciudad del Este', 'Concepción', 'Villa Hayes', 'Fuerte Olimpo'])
      expect(CIUDADES).toContain(c)
    expect(new Set(CIUDADES).size).toBe(CIUDADES.length)
  })
})
