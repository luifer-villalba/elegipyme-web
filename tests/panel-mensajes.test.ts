import { describe, expect, it } from 'vitest'
import { aplicarEdicion, CAMPOS_EDITABLES, valorEnFormulario } from '../src/lib/alta/panel/edicion'
import { linkEscribirle, mensajeParaPyme } from '../src/lib/alta/panel/mensajes'

const SITIO = { nombre: 'Entre Pymes', url: 'https://entrepymes.com.py/' }

describe('mensajeParaPyme', () => {
  it('saluda por el primer nombre y dice de qué ficha', () => {
    expect(mensajeParaPyme({ contacto: 'Rosa Benítez', negocio: 'Doña Rosa', estado: 'recibida' }, SITIO)).toBe(
      'Hola, Rosa. Te escribo de Entre Pymes por la ficha de Doña Rosa.'
    )
  })
  it('sin nombre de contacto, solo "Hola."', () => {
    expect(mensajeParaPyme({ negocio: 'Doña Rosa', estado: 'recibida' }, SITIO)).toMatch(/^Hola\. Te escribo/)
  })
  it('corrección: el motivo y la nota; "Otro" no se nombra', () => {
    const m = mensajeParaPyme(
      {
        contacto: 'Rosa',
        negocio: 'Doña Rosa',
        estado: 'correccion',
        motivo: 'El logo no se ve bien',
        nota: 'Mandá uno más grande.'
      },
      SITIO
    )
    expect(m).toContain('El logo no se ve bien. Mandá uno más grande.')
    const otro = mensajeParaPyme(
      { negocio: 'X', estado: 'correccion', motivo: 'Otro', nota: 'Falta el barrio.' },
      SITIO
    )
    expect(otro).not.toContain('Otro')
    expect(otro).toContain('Falta el barrio.')
  })
  it('aprobada: el link a la ficha, sin doble barra', () => {
    expect(mensajeParaPyme({ negocio: 'X', estado: 'aprobada', slug: 'dona-rosa' }, SITIO)).toContain(
      'Ya está publicada: https://entrepymes.com.py/dona-rosa'
    )
  })
  it('aprobada pero pendiente de publicar: no manda un link que todavía no anda', () => {
    const m = mensajeParaPyme({ negocio: 'X', estado: 'aprobada', slug: 'dona-rosa', pendiente: true }, SITIO)
    expect(m).toContain('Ya está aprobada. En unos minutos sale en https://entrepymes.com.py/dona-rosa')
    expect(m).not.toContain('Ya está publicada')
  })
  it('rechazada: lleva el motivo', () => {
    const m = mensajeParaPyme(
      { negocio: 'X', estado: 'rechazada', motivo: 'No es una pyme', nota: 'Es una cadena.' },
      SITIO
    )
    expect(m).toContain('No la vamos a publicar: No es una pyme. Es una cadena.')
  })
  it('wa.me con todo codificado', () => {
    expect(linkEscribirle('595981234567', 'Hola & chau\nsí')).toBe(
      'https://wa.me/595981234567?text=Hola%20%26%20chau%0As%C3%AD'
    )
  })
})

describe('edición', () => {
  it('listas en renglones, ida y vuelta', () => {
    const productos = CAMPOS_EDITABLES.find((c) => c.clave === 'productos')
    if (!productos) throw new Error('falta productos')
    expect(valorEnFormulario({ productos: ['chipa', 'pan'] }, productos)).toBe('chipa\npan')
    expect(aplicarEdicion({ productos: ['chipa'] }, { productos: ' chipa \n\n pan ' }).productos).toEqual([
      'chipa',
      'pan'
    ])
  })
  it('vacío borra el campo; lo que no vino queda igual', () => {
    const r = aplicarEdicion({ frase: 'x', barrio: 'Centro', logo: 'https://a/b' }, { frase: '  ', productos: '' })
    expect(r).toEqual({ barrio: 'Centro', logo: 'https://a/b' })
  })
  it('no toca claves que no son editables', () => {
    expect(aplicarEdicion({ rubro: 'alimentos' }, { rubro: 'otro' } as Record<string, string>)).toEqual({
      rubro: 'alimentos'
    })
  })
})
