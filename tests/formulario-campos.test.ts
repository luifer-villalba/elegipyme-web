import { describe, expect, it } from 'vitest'
import {
  avisoDelPaso,
  leerGuaranies,
  preciosDeFilas,
  sumarEtiquetas,
  textoQuedan,
  textoReanudar
} from '../src/islands/formulario/campos'

describe('sumarEtiquetas', () => {
  it('parte por comas, limpia y no repite (sin mirar mayúsculas)', () => {
    const r = sumarEtiquetas(['Pan casero'], ' pan casero, facturas ,, TORTAS DE CUMPLEAÑOS ', 12)
    expect(r.lista).toEqual(['Pan casero', 'facturas', 'Tortas de cumpleaños'])
    expect(r.aviso).toBeUndefined()
  })
  it('no pasa del máximo y avisa', () => {
    const r = sumarEtiquetas(['a', 'b', 'c', 'd'], 'e, f', 5)
    expect(r.lista).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(r.aviso).toBe('Ya tenés 5. Sacá uno para sumar otro.')
  })
  it('corta cada etiqueta al largo dado', () => {
    expect(sumarEtiquetas([], 'x'.repeat(50), 12, 40).lista[0]).toHaveLength(40)
  })
})

describe('textoQuedan', () => {
  it('cuenta lo que queda', () => {
    expect(textoQuedan('hola', 90)).toBe('Te quedan 86 letras')
    expect(textoQuedan('x'.repeat(89), 90)).toBe('Te queda 1 letra')
    expect(textoQuedan('x'.repeat(90), 90)).toBe('No te quedan letras')
  })
})

describe('leerGuaranies', () => {
  it('lee montos con puntos, espacios o "Gs."', () => {
    expect(leerGuaranies('120.000')).toBe(120000)
    expect(leerGuaranies('Gs. 25 000')).toBe(25000)
    expect(leerGuaranies('')).toBeUndefined()
    expect(leerGuaranies('mucho')).toBeUndefined()
    expect(leerGuaranies('0')).toBeUndefined()
  })
})

describe('preciosDeFilas', () => {
  it('saltea filas vacías y guarda las a medias para que el esquema las marque', () => {
    expect(
      preciosDeFilas([
        { que: 'Torta', desde: '120.000' },
        { que: '', desde: '' },
        { que: 'Facturas', desde: '' }
      ])
    ).toEqual([{ que: 'Torta', desde: 120000 }, { que: 'Facturas' }])
  })
})

describe('avisoDelPaso', () => {
  it('nombra el primer faltante y cuántos más hay', () => {
    expect(avisoDelPaso([])).toBe('')
    expect(avisoDelPaso([{ campo: 'frase', mensaje: 'Escribí una frase.' }])).toBe('Escribí una frase.')
    expect(
      avisoDelPaso([
        { campo: 'nombre', mensaje: 'Escribí el nombre.' },
        { campo: 'frase', mensaje: 'Escribí una frase.' },
        { campo: 'rubro', mensaje: 'Elegí un rubro.' }
      ])
    ).toBe('Escribí el nombre. Y faltan 2 cosas más en este paso.')
    expect(
      avisoDelPaso([
        { campo: 'nombre', mensaje: 'Escribí el nombre.' },
        { campo: 'frase', mensaje: 'Escribí una frase.' }
      ])
    ).toBe('Escribí el nombre. Y falta 1 cosa más en este paso.')
  })
})

describe('textoReanudar', () => {
  it('dice de qué negocio es la ficha si tiene nombre', () => {
    expect(textoReanudar({ nombre: 'Panadería Don Luis' })).toBe(
      'Tenés una ficha a medio cargar de Panadería Don Luis.'
    )
    expect(textoReanudar({})).toBe('Tenés una ficha a medio cargar.')
  })
})
