import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'

const SQL = ['0001_alta.sql', '0002_solicitudes.sql'].map((m) => readFileSync(`migrations/${m}`, 'utf8')).join('\n')
let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(SQL)
})

const insertar = (id: string, extra: Record<string, string> = {}) => {
  const campos = { id, datos: '{"nombre":"X","rubro":"alimentos"}', ...extra }
  const claves = Object.keys(campos)
  db.prepare(`INSERT INTO fichas (${claves.join(', ')}) VALUES (${claves.map(() => '?').join(', ')})`).run(
    ...Object.values(campos)
  )
}

describe('migración 0001', () => {
  it('una ficha nueva queda recibida', () => {
    insertar('a')
    expect(db.prepare('SELECT estado FROM fichas WHERE id = ?').get('a')).toEqual({ estado: 'recibida' })
  })

  it('no acepta un estado que no existe', () => {
    expect(() => insertar('a', { estado: 'publicada' })).toThrow(/CHECK/)
  })

  it('una ficha aprobada tiene que tener slug', () => {
    expect(() => insertar('a', { estado: 'aprobada' })).toThrow(/CHECK/)
    insertar('b', { estado: 'aprobada', slug: 'b' })
  })

  it('dos fichas no pueden tener el mismo slug', () => {
    insertar('a', { slug: 'igual' })
    expect(() => insertar('b', { slug: 'igual' })).toThrow(/UNIQUE/)
  })

  it('datos tiene que ser JSON', () => {
    expect(() => insertar('a', { datos: 'no es json' })).toThrow(/CHECK/)
    expect(() => insertar('b', { datos: '[]' })).toThrow(/CHECK/)
  })

  it('borrar la ficha borra sus datos privados y sus eventos', () => {
    insertar('a')
    db.prepare('INSERT INTO privados (ficha_id, datos) VALUES (?, ?)').run('a', '{}')
    db.prepare('INSERT INTO eventos (ficha_id, quien, accion) VALUES (?, ?, ?)').run('a', 'sistema', 'recibida')
    db.prepare('DELETE FROM fichas WHERE id = ?').run('a')
    expect(db.prepare('SELECT count(*) AS n FROM privados').get()).toEqual({ n: 0 })
    expect(db.prepare('SELECT count(*) AS n FROM eventos').get()).toEqual({ n: 0 })
  })
})

describe('migración 0002', () => {
  it('chequeos acepta JSON o nada, y rechaza lo que no es JSON', () => {
    insertar('a', { chequeos: '{"celular":true}' })
    insertar('b')
    expect(db.prepare('SELECT chequeos FROM fichas WHERE id = ?').get('b')).toEqual({ chequeos: null })
    expect(() => insertar('c', { chequeos: 'no es json' })).toThrow(/CHECK/)
  })

  it('envios guarda la hora sola', () => {
    db.prepare('INSERT INTO envios (ip) VALUES (?)').run('abc')
    const fila = db.prepare('SELECT cuando FROM envios').get() as { cuando: string }
    expect(fila.cuando).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  })

  it('padron acepta una socia sin RUC', () => {
    db.prepare('INSERT INTO padron (nombre) VALUES (?)').run('dulces mirta')
    expect(db.prepare('SELECT ruc FROM padron').get()).toEqual({ ruc: null })
  })
})
