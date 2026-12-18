import { describe, expect, it, vi } from 'vitest'
import { publicar } from '../src/lib/alta/panel/publicar'
import { crearD1 } from './apoyo/d1-sqlite'

function base() {
  const db = crearD1()
  db.sqlite.exec(`INSERT INTO fichas (id, estado, slug, datos, publicar_pendiente) VALUES
    ('a', 'aprobada', 'a', '{}', 1), ('b', 'rechazada', 'b', '{}', 1), ('c', 'recibida', NULL, '{}', 0)`)
  return db
}
const pendientes = (db: ReturnType<typeof crearD1>) =>
  (db.sqlite.prepare('SELECT id FROM fichas WHERE publicar_pendiente = 1 ORDER BY id').all() as { id: string }[]).map(
    (f) => f.id
  )
const HOOK = 'https://api.cloudflare.com/hook/x'

describe('publicar', () => {
  it('hook 200 → limpia las pendientes y llama una vez con POST', async () => {
    const db = base()
    const traer = vi.fn(async () => new Response('{}', { status: 200 }))
    expect(await publicar(db, HOOK, traer)).toEqual({ ok: true })
    expect(traer).toHaveBeenCalledTimes(1)
    expect(traer).toHaveBeenCalledWith(HOOK, expect.objectContaining({ method: 'POST' }))
    expect(pendientes(db)).toEqual([])
  })
  it('hook 500 → quedan pendientes y el mensaje dice qué hacer', async () => {
    const db = base()
    const r = await publicar(db, HOOK, async () => new Response('', { status: 500 }))
    expect(r).toEqual({ ok: false, mensaje: 'No se pudo publicar. Tocá Publicar ahora.' })
    expect(pendientes(db)).toEqual(['a', 'b'])
  })
  it('hook que no responde → corta y quedan pendientes', async () => {
    const db = base()
    const colgado = (_u: string, init?: RequestInit) =>
      new Promise<Response>((_, fallar) => init?.signal?.addEventListener('abort', () => fallar(new Error('abort'))))
    const r = await publicar(db, HOOK, colgado, 20)
    expect(r.ok).toBe(false)
    expect(pendientes(db)).toEqual(['a', 'b'])
  })
  it('sin DEPLOY_HOOK_URL → quedan pendientes, sin tirar error', async () => {
    const db = base()
    const traer = vi.fn()
    const r = await publicar(db, undefined, traer)
    expect(r.ok).toBe(false)
    expect(traer).not.toHaveBeenCalled()
    expect(pendientes(db)).toEqual(['a', 'b'])
  })
  it('sin pendientes no llama al hook', async () => {
    const db = crearD1()
    const traer = vi.fn()
    expect(await publicar(db, HOOK, traer)).toEqual({ ok: true })
    expect(traer).not.toHaveBeenCalled()
  })
  it('una que queda pendiente mientras el hook responde no se limpia', async () => {
    const db = base()
    const r = await publicar(db, HOOK, async () => {
      db.sqlite.exec(`UPDATE fichas SET publicar_pendiente = 1 WHERE id = 'c'`)
      return new Response('{}', { status: 200 })
    })
    expect(r.ok).toBe(true)
    expect(pendientes(db)).toEqual(['c'])
  })

  it('picos (D-040): si se publicó hace poco, aprobar deja la ficha en espera sin llamar', async () => {
    const db = base()
    const traer = vi.fn(async () => new Response('{}', { status: 200 }))
    expect(await publicar(db, HOOK, traer)).toEqual({ ok: true })
    db.sqlite.exec(`UPDATE fichas SET publicar_pendiente = 1 WHERE id = 'c'`)
    expect(await publicar(db, HOOK, traer)).toEqual({ ok: true, enEspera: true })
    expect(traer).toHaveBeenCalledTimes(1)
    expect(pendientes(db)).toEqual(['c'])
  })
  it('picos (D-040): Publicar ahora (forzar) publica aunque se haya publicado hace poco', async () => {
    const db = base()
    const traer = vi.fn(async () => new Response('{}', { status: 200 }))
    await publicar(db, HOOK, traer)
    db.sqlite.exec(`UPDATE fichas SET publicar_pendiente = 1 WHERE id = 'c'`)
    expect(await publicar(db, HOOK, traer, undefined, { forzar: true })).toEqual({ ok: true })
    expect(traer).toHaveBeenCalledTimes(2)
    expect(pendientes(db)).toEqual([])
  })
  it('picos (D-040): una publicación de hace más de 10 minutos no frena', async () => {
    const db = base()
    db.sqlite.exec(
      `INSERT INTO eventos (ficha_id, quien, accion, cuando) VALUES ('c', 'panel', 'publicada', datetime('now', '-11 minutes'))`
    )
    const traer = vi.fn(async () => new Response('{}', { status: 200 }))
    expect(await publicar(db, HOOK, traer)).toEqual({ ok: true })
    expect(traer).toHaveBeenCalledTimes(1)
  })
  it('anota en el historial cada ficha publicada', async () => {
    const db = base()
    await publicar(db, HOOK, async () => new Response('{}', { status: 200 }))
    const filas = db.sqlite.prepare("SELECT ficha_id FROM eventos WHERE accion = 'publicada' ORDER BY ficha_id").all()
    expect(filas).toEqual([{ ficha_id: 'a' }, { ficha_id: 'b' }])
  })
})
