import { describe, expect, it } from 'vitest'
import {
  limpiarEmail,
  limpiarUrl,
  parsearTelefono,
  suavizarMayusculas,
  telefonoSchema,
  texto
} from '../src/lib/ficha/limpieza'

describe('teléfonos', () => {
  it('celular con apóstrofo', () => {
    expect(parsearTelefono("'595981123456")).toEqual({
      whatsapp: '595981123456',
      llamar: '+595981123456',
      mostrar: '0981 123 456'
    })
  })
  it('celular en formato local', () => {
    expect(parsearTelefono("'0982283065")?.whatsapp).toBe('595982283065')
  })
  it('fijo: se puede llamar, sin WhatsApp', () => {
    const t = parsearTelefono("'59521671216")
    expect(t?.whatsapp).toBeUndefined()
    expect(t?.llamar).toBe('+59521671216')
  })
  it('dos números pegados: el celular va a WhatsApp', () => {
    expect(parsearTelefono("'595981674404021525587")?.whatsapp).toBe('595981674404')
  })
  it('un número incompleto no se muestra', () => {
    expect(parsearTelefono("'59598258738")).toBeUndefined()
  })
})

describe('mayúsculas', () => {
  it('pasa a oración el texto todo en mayúsculas', () => {
    expect(suavizarMayusculas('VENTA DE LUBRICANTES DE VEHICULOS')).toBe('Venta de lubricantes de vehiculos')
    expect(suavizarMayusculas('Venta de joyas')).toBe('Venta de joyas')
  })
})

describe('texto, url y email', () => {
  it('texto saca emojis y espacios de más', () => {
    expect(texto(' Hola 👋  pyme ')).toBe('Hola pyme')
  })
  it('limpiarUrl agrega https a un dominio suelto', () => {
    expect(limpiarUrl('www.ejemplo.com.py')).toBe('https://www.ejemplo.com.py/')
  })
  it('limpiarEmail descarta lo que no es email', () => {
    expect(limpiarEmail('no es email')).toBeUndefined()
  })
})

describe('telefonoSchema', () => {
  it('los tres campos son del mismo número y se muestra algo', () => {
    const bien = parsearTelefono('0981 123 456')
    expect(telefonoSchema.safeParse(bien).success).toBe(true)
    expect(telefonoSchema.safeParse({ ...bien, llamar: '+595982999888' }).success).toBe(false)
    expect(telefonoSchema.safeParse({ ...bien, mostrar: '' }).success).toBe(false)
  })

  it('todo lo que devuelve parsearTelefono pasa el esquema, también un fijo corto', () => {
    for (const n of ['021 234 567', '02112345', '061 512 345', '0981 123 456']) {
      const t = parsearTelefono(n)
      if (t) expect(telefonoSchema.safeParse(t).success, n).toBe(true)
    }
  })
})
