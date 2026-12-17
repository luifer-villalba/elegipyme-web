import { describe, expect, it } from 'vitest'
import { borradorVacio } from '../src/lib/alta/formulario/borrador'
import {
  type Almacen,
  CLAVE_BORRADOR,
  abrirCajaImagenes,
  borrarBorrador,
  guardarBorrador,
  leerBorrador
} from '../src/lib/alta/formulario/guardado'

function almacenDeMentira(): Almacen & { datos: Map<string, string> } {
  const datos = new Map<string, string>()
  return {
    datos,
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => {
      datos.set(k, v)
    },
    removeItem: (k) => {
      datos.delete(k)
    }
  }
}

const quePuedeTirar: Almacen = {
  getItem: () => null,
  setItem: () => {
    throw new Error('cuota')
  },
  removeItem: () => {}
}

describe('borrador en localStorage', () => {
  it('ida y vuelta conserva todo y devuelve la hora local', () => {
    const a = almacenDeMentira()
    const b = {
      ...borradorVacio(),
      paso: 3,
      ficha: { nombre: 'Panadería Lupe' },
      pies: ['El horno']
    }
    const ahora = new Date(2026, 0, 1, 14, 32)
    expect(guardarBorrador(a, b, ahora)).toBe('14:32')
    expect(a.datos.has(CLAVE_BORRADOR)).toBe(true)
    expect(leerBorrador(a)).toEqual({ ...b, guardado: ahora.toISOString() })
  })

  it('con dos dígitos en la hora', () => {
    const ahora = new Date(2026, 0, 1, 9, 5)
    expect(guardarBorrador(almacenDeMentira(), borradorVacio(), ahora)).toBe('09:05')
  })

  it('si el almacén tira, devuelve undefined sin tirar', () => {
    expect(guardarBorrador(quePuedeTirar, borradorVacio(), new Date())).toBeUndefined()
  })

  it('sin almacén no hace nada', () => {
    expect(guardarBorrador(undefined, borradorVacio(), new Date())).toBeUndefined()
    expect(leerBorrador(undefined)).toBeUndefined()
    expect(() => borrarBorrador(undefined)).not.toThrow()
  })

  it('leer devuelve undefined si no hay, no es JSON o es de otra versión', () => {
    const a = almacenDeMentira()
    expect(leerBorrador(a)).toBeUndefined()
    a.setItem(CLAVE_BORRADOR, '{')
    expect(leerBorrador(a)).toBeUndefined()
    a.setItem(CLAVE_BORRADOR, JSON.stringify({ ...borradorVacio(), version: 2 }))
    expect(leerBorrador(a)).toBeUndefined()
    a.setItem(CLAVE_BORRADOR, JSON.stringify({ version: 1, paso: 'uno' }))
    expect(leerBorrador(a)).toBeUndefined()
    a.setItem(CLAVE_BORRADOR, 'null')
    expect(leerBorrador(a)).toBeUndefined()
  })

  it('borrar saca el borrador', () => {
    const a = almacenDeMentira()
    guardarBorrador(a, borradorVacio(), new Date())
    borrarBorrador(a)
    expect(leerBorrador(a)).toBeUndefined()
  })
})

describe('caja de imágenes', () => {
  it('sin IndexedDB devuelve undefined', async () => {
    expect(await abrirCajaImagenes(undefined)).toBeUndefined()
  })
})
