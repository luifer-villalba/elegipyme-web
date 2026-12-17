import { beforeEach, describe, expect, it } from 'vitest'
import { buscarCandidatas, contarEnvios, cruzarPadron, guardarSolicitud, registrarEnvio } from '../src/lib/alta/base'
import type { Chequeos } from '../src/lib/alta/chequeos'
import { CAMPOS_PRIVADOS } from '../src/lib/ficha/esquema'
import { crearD1 } from './apoyo/d1-sqlite'
import { fichaValida, privadoValido } from './apoyo/solicitud'

let db: ReturnType<typeof crearD1>
beforeEach(() => {
  db = crearD1()
})

const chequeos: Chequeos = { duplicados: [], celular: true, logo: 'ok', socia: null }
const guardar = (id: string, extra: { ruc?: string } = {}) =>
  guardarSolicitud(db, {
    id,
    ficha: fichaValida(),
    privado: { ...privadoValido(), ...extra },
    nivel: 'lista',
    chequeos
  })
const contar = (tabla: string) => (db.sqlite.prepare(`SELECT count(*) AS n FROM ${tabla}`).get() as { n: number }).n

describe('envíos', () => {
  it('cuenta los de esa IP desde una hora', async () => {
    await registrarEnvio(db, 'hash-a')
    await registrarEnvio(db, 'hash-a')
    await registrarEnvio(db, 'hash-b')
    expect(await contarEnvios(db, 'hash-a', '2000-01-01 00:00:00')).toBe(2)
    expect(await contarEnvios(db, 'hash-a', '2999-01-01 00:00:00')).toBe(0)
  })
})

describe('guardarSolicitud', () => {
  it('deja la ficha recibida, sus privados y el evento', async () => {
    await guardar('a')
    expect(db.sqlite.prepare('SELECT estado, nivel, slug, chequeos FROM fichas').get()).toEqual({
      estado: 'recibida',
      nivel: 'lista',
      slug: null,
      chequeos: JSON.stringify(chequeos)
    })
    expect(contar('privados')).toBe(1)
    expect(db.sqlite.prepare('SELECT quien, accion FROM eventos').get()).toEqual({
      quien: 'formulario',
      accion: 'recibida'
    })
  })

  it('si falla privados, no queda la ficha', async () => {
    db.sqlite.exec('PRAGMA foreign_keys = OFF')
    db.sqlite.prepare('INSERT INTO privados (ficha_id, datos) VALUES (?, ?)').run('b', '{}')
    db.sqlite.exec('PRAGMA foreign_keys = ON')
    await expect(guardar('b')).rejects.toThrow()
    expect(contar('fichas')).toBe(0)
    expect(contar('eventos')).toBe(0)
  })
})

describe('buscarCandidatas', () => {
  it('trae WhatsApp y RUC, sin rechazadas ni otros privados', async () => {
    await guardar('a', { ruc: '80012345-6' })
    await guardar('b')
    db.sqlite.prepare("UPDATE fichas SET estado = 'rechazada' WHERE id = 'b'").run()
    const c = await buscarCandidatas(db)
    expect(c).toEqual([
      { id: 'a', nombre: fichaValida().nombre, whatsapp: fichaValida().whatsapp?.whatsapp, ruc: '80012345-6' }
    ])
    const otrasPrivadas = CAMPOS_PRIVADOS.filter((k) => k !== 'ruc')
    expect(Object.keys(c[0]).filter((k) => otrasPrivadas.includes(k))).toEqual([])
  })
})

describe('cruzarPadron', () => {
  const socia = { esSocia: 'si' as const, ruc: '80012345-6' }
  it('no es socia → nada', async () => {
    expect(await cruzarPadron(db, { esSocia: 'no' }, 'X')).toBeNull()
  })
  it('padrón vacío → revisar', async () => {
    expect(await cruzarPadron(db, socia, 'X')).toBe('revisar')
  })
  it('coincide por RUC o por nombre, si no, no coincide', async () => {
    db.sqlite.prepare('INSERT INTO padron (nombre, ruc) VALUES (?, ?)').run('dulces mirta', '80012345-6')
    expect(await cruzarPadron(db, socia, 'Otra')).toBe('coincide')
    expect(await cruzarPadron(db, { esSocia: 'si' }, 'Dulces Mirta')).toBe('coincide')
    expect(await cruzarPadron(db, { esSocia: 'si', ruc: '1234567-8' }, 'Otra')).toBe('no-coincide')
  })
})
