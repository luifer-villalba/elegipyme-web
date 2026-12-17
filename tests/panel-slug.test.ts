import { describe, expect, it } from 'vitest'
import { slugLibre } from '../src/lib/alta/panel/slug'

describe('slugLibre', () => {
  it('usa el nombre si está libre', () => {
    expect(slugLibre('Panadería Don Luis', 'Luque', new Set())).toBe('panaderia-don-luis')
  })
  it('si está ocupado le suma la ciudad', () => {
    expect(slugLibre('Panadería Don Luis', 'Luque', new Set(['panaderia-don-luis']))).toBe('panaderia-don-luis-luque')
  })
  it('si también está ocupado, un número', () => {
    const ocupados = new Set(['panaderia-don-luis', 'panaderia-don-luis-luque'])
    expect(slugLibre('Panadería Don Luis', 'Luque', ocupados)).toBe('panaderia-don-luis-2')
    ocupados.add('panaderia-don-luis-2')
    expect(slugLibre('Panadería Don Luis', 'Luque', ocupados)).toBe('panaderia-don-luis-3')
  })
  it('sin ciudad pasa directo al número', () => {
    expect(slugLibre('Panadería Don Luis', undefined, new Set(['panaderia-don-luis']))).toBe('panaderia-don-luis-2')
  })
  it('nunca devuelve un reservado', () => {
    expect(slugLibre('Buscar', 'Asunción', new Set())).toBe('buscar-asuncion')
    expect(slugLibre('Admin', undefined, new Set())).toBe('admin-2')
  })
  it('un nombre sin letras ni números es un error claro', () => {
    expect(() => slugLibre('¡¡¡', 'Luque', new Set())).toThrow(/nombre/)
  })
})
