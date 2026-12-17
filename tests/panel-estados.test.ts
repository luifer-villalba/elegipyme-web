import { describe, expect, it } from 'vitest'
import { ESTADOS, MOTIVOS_CORRECCION, MOTIVOS_RECHAZO, puede } from '../src/lib/alta/panel/estados'
import { crearD1 } from './apoyo/d1-sqlite'

describe('acciones del panel según el estado', () => {
  it('una rechazada se puede reconsiderar y aprobar', () => {
    expect(puede('rechazada', 'aprobar')).toBe(true)
  })
  it('a una aprobada no se le pide corrección ni se la vuelve a aprobar', () => {
    expect(puede('aprobada', 'correccion')).toBe(false)
    expect(puede('aprobada', 'aprobar')).toBe(false)
    expect(puede('aprobada', 'aprobar-socia')).toBe(false)
  })
  it('editar y verificar valen en cualquier estado', () => {
    for (const e of ESTADOS) {
      expect(puede(e, 'editar')).toBe(true)
      expect(puede(e, 'verificar')).toBe(true)
    }
  })
  it('una aprobada se puede bajar (rechazar)', () => {
    expect(puede('aprobada', 'rechazar')).toBe(true)
  })
  it('los motivos terminan en "Otro"', () => {
    expect(MOTIVOS_CORRECCION.at(-1)).toBe('Otro')
    expect(MOTIVOS_RECHAZO.at(-1)).toBe('Otro')
    expect(MOTIVOS_RECHAZO).toContain('Está repetida')
  })
})

describe('migración 0003', () => {
  it('agrega publicar_pendiente en 0 y no acepta otros valores', () => {
    const db = crearD1()
    db.sqlite.exec(`INSERT INTO fichas (id, datos) VALUES ('a', '{}')`)
    expect(db.sqlite.prepare('SELECT publicar_pendiente AS p FROM fichas').get()).toEqual({ p: 0 })
    expect(() => db.sqlite.exec(`UPDATE fichas SET publicar_pendiente = 2`)).toThrow()
  })
})
