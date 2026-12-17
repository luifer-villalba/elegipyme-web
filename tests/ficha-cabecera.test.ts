import { describe, expect, it } from 'vitest'
import { lugarCabecera, portadaCabecera } from '../src/lib/presentacion'

describe('lugarCabecera', () => {
  it('barrio y ciudad, separados por coma', () => {
    expect(lugarCabecera({ barrio: 'Centro', ciudad: 'Luque' })).toBe('Centro, Luque')
  })
  it('con un solo dato, ese dato', () => {
    expect(lugarCabecera({ ciudad: 'Luque' })).toBe('Luque')
    expect(lugarCabecera({ barrio: 'Centro' })).toBe('Centro')
  })
  it('sin datos, nada', () => {
    expect(lugarCabecera({})).toBeUndefined()
  })
})

describe('portadaCabecera', () => {
  const generada = '/portadas/x-ficha-abc.png'
  it('la imagen local de muestra va tal cual', () => {
    expect(portadaCabecera('/muestra/x-portada.svg', generada)).toBe('/muestra/x-portada.svg')
  })
  it('una foto externa pasa por la portada generada', () => {
    expect(portadaCabecera('https://ejemplo.com/foto.jpg', generada)).toBe(generada)
  })
  it('sin foto, la portada generada', () => {
    expect(portadaCabecera(undefined, generada)).toBe(generada)
  })
})
