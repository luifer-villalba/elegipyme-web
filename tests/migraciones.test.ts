import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'

const SQL = readFileSync('migrations/0001_alta.sql', 'utf8')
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
