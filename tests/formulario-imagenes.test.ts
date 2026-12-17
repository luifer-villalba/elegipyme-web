import { describe, expect, it } from 'vitest'
import { correr } from '../src/islands/formulario/fotos'
import { textoParaIa } from '../src/islands/formulario/logo'

describe('correr (ordenar fotos)', () => {
  it('sube y baja un lugar', () => {
    expect(correr(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(correr(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
  })
  it('no se sale de la lista', () => {
    const lista = ['a', 'b']
    expect(correr(lista, 0, -1)).toBe(lista)
    expect(correr(lista, 1, 1)).toBe(lista)
    expect(correr(lista, 5, -1)).toBe(lista)
  })
})

describe('textoParaIa', () => {
  it('lleva el nombre y el rubro ya puestos', () => {
    const t = textoParaIa('Panadería Don Luis', 'Alimentos')
    expect(t).toContain('"Panadería Don Luis"')
    expect(t).toContain('rubro alimentos')
    expect(t).toContain('cuadrada')
  })
  it('sin nombre ni rubro, igual se entiende y no deja huecos', () => {
    const t = textoParaIa('', '')
    expect(t).toContain('para mi negocio.')
    expect(t).not.toMatch(/""|rubro ,|undefined/)
  })
})
