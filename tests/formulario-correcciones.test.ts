import { describe, expect, it } from 'vitest'
import { corregirLink, corregirTexto, leerDocumento, leerWhatsapp } from '../src/lib/alta/formulario/correcciones'

describe('corregirTexto', () => {
  it('pasa las mayúsculas sostenidas a oración y avisa', () => {
    const r = corregirTexto('PANADERIA  DON LUIS ')
    expect(r.valor).toBe('Panaderia don luis')
    expect(r.aviso).toBe('Lo pasamos a "Panaderia don luis". ¿Está bien?')
  })
  it('no avisa si no hace falta', () => {
    expect(corregirTexto('Panadería Don Luis')).toEqual({ valor: 'Panadería Don Luis' })
  })
  it('saca espacios repetidos y de los bordes sin avisar', () => {
    expect(corregirTexto('  Panadería   Don Luis ')).toEqual({ valor: 'Panadería Don Luis' })
  })
})

describe('corregirLink', () => {
  it('agrega https:// y avisa', () => {
    expect(corregirLink('mipagina.com.py')).toEqual({
      valor: 'https://mipagina.com.py',
      aviso: 'Le agregamos https:// al principio.'
    })
  })
  it('deja como está un link completo', () => {
    expect(corregirLink('https://mipagina.com.py/').aviso).toBeUndefined()
  })
})

describe('leerWhatsapp', () => {
  it.each(['0981-123-456', '+595 981 123456', '981123456'])('lee %s', (v) => {
    const r = leerWhatsapp(v)
    expect(r.ok && r.mostrar).toBe('+595 981 123 456')
    expect(r.ok && r.valor?.whatsapp).toBe('595981123456')
  })
  it('rechaza un fijo', () => {
    expect(leerWhatsapp('021 123 456')).toEqual({
      ok: false,
      mensaje: 'Ese número es de línea fija. Para WhatsApp escribí un celular, como 0981 123 456.'
    })
  })
  it('avisa si falta un dígito', () => {
    expect(leerWhatsapp('0981 12345')).toEqual({
      ok: false,
      mensaje: 'Al número le falta un dígito. Tiene que ser como 0981 123 456.'
    })
  })
})

describe('leerDocumento', () => {
  it('cédula con puntos', () => expect(leerDocumento('1.234.567')).toEqual({ cedula: '1234567' }))
  it('cédula sola', () => expect(leerDocumento('1234567')).toEqual({ cedula: '1234567' }))
  it('RUC con guion', () => expect(leerDocumento('80012345-6')).toEqual({ ruc: '80012345-6' }))
  it('otra cosa', () =>
    expect(leerDocumento('hola')).toEqual({
      error: 'Escribí el RUC con el guion (80012345-6) o la cédula solo con números.'
    }))
})
