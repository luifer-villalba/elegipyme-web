import { beforeEach, describe, expect, it } from 'vitest'
import { onRequestPost } from '../functions/api/pedidos'
import { hashIp } from '../src/lib/alta/controles'
import { type DependenciasPedido, MAX_BYTES_PEDIDO, recibirPedido } from '../src/lib/pedidos/recibir'
import { crearD1 } from './apoyo/d1-sqlite'

let db: ReturnType<typeof crearD1>
let turnstile: boolean
let ids: number

beforeEach(() => {
  db = crearD1()
  turnstile = true
  ids = 0
  const ficha = (id: string, slug: string | null, estado: string) =>
    db.sqlite.prepare('INSERT INTO fichas (id, slug, estado, datos) VALUES (?, ?, ?, ?)').run(id, slug, estado, '{}')
  ficha('f1', 'panaderia-dona-rosa', 'aprobada')
  ficha('f2', 'taller-en-revision', 'recibida')
  ficha('f3', 'ficha-dada-de-baja', 'rechazada')
})

const deps = (extra: Partial<DependenciasPedido> = {}): DependenciasPedido => ({
  db,
  verificarTurnstile: async () => turnstile,
  sal: 'sal-de-prueba',
  ahora: () => new Date(),
  nuevoId: () => `p-${++ids}`,
  ...extra
})

const valido = () => ({
  slug: 'panaderia-dona-rosa',
  motivo: 'cambio',
  mensaje: 'Nos mudamos a otra calle.',
  contacto: '0981 234 567'
})

const armar = (cuerpo: unknown = valido()) =>
  new Request('https://elegipyme.test/api/pedidos', {
    method: 'POST',
    body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    headers: {
      'content-type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
      'cf-turnstile-response': 'token'
    }
  })

const pedidos = () => db.sqlite.prepare('SELECT * FROM pedidos').all() as Record<string, unknown>[]
const campos = async (res: Response) =>
  ((await res.json()) as { errores?: { campo: string }[] }).errores?.map((e) => e.campo)

describe('recibirPedido', () => {
  it('un pedido válido queda guardado como nuevo, con el contacto limpio y sin la IP', async () => {
    const res = await recibirPedido(armar(), deps())
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true, id: 'p-1' })
    const [p] = pedidos()
    expect(p).toMatchObject({
      id: 'p-1',
      slug: 'panaderia-dona-rosa',
      motivo: 'cambio',
      mensaje: 'Nos mudamos a otra calle.',
      contacto: '+595981234567',
      estado: 'nuevo',
      ip_hash: await hashIp('sal-de-prueba', '203.0.113.7')
    })
    expect(JSON.stringify(p)).not.toContain('203.0.113.7')
  })

  it('una baja sin mensaje y con email también entra', async () => {
    const res = await recibirPedido(
      armar({ slug: 'panaderia-dona-rosa', motivo: 'baja', contacto: 'Rosa@Ejemplo.com' }),
      deps()
    )
    expect(res.status).toBe(201)
    expect(pedidos()[0]).toMatchObject({ motivo: 'baja', mensaje: null, contacto: 'rosa@ejemplo.com' })
  })

  it('sin Turnstile es un 403 y no guarda nada', async () => {
    turnstile = false
    const res = await recibirPedido(armar(), deps())
    expect(res.status).toBe(403)
    expect(pedidos()).toHaveLength(0)
  })

  it('un slug que no es de una ficha publicada es un 400', async () => {
    for (const slug of ['no-existe', 'taller-en-revision', 'ficha-dada-de-baja']) {
      const res = await recibirPedido(armar({ ...valido(), slug }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['slug'])
    }
    expect(pedidos()).toHaveLength(0)
  })

  it('sin contacto, o con uno que no es WhatsApp ni email, es un 400', async () => {
    for (const contacto of ['', '   ', 'llamame', 'rosa@', undefined]) {
      const res = await recibirPedido(armar({ ...valido(), contacto }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['contacto'])
    }
    expect(pedidos()).toHaveLength(0)
  })

  it('un mensaje de más de 500 letras es un 400', async () => {
    const res = await recibirPedido(armar({ ...valido(), mensaje: 'a'.repeat(501) }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toEqual(['mensaje'])
    expect((await recibirPedido(armar({ ...valido(), mensaje: 'a'.repeat(500) }), deps())).status).toBe(201)
  })

  it('un motivo fuera de la lista es un 400', async () => {
    const res = await recibirPedido(armar({ ...valido(), motivo: 'borrar-todo' }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toEqual(['motivo'])
  })

  it('algo que no es JSON es un 400 claro', async () => {
    const res = await recibirPedido(armar('no es json'), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toEqual(['formulario'])
  })

  it('el sexto envío de la hora desde la misma IP es un 429', async () => {
    const hash = await hashIp('sal-de-prueba', '203.0.113.7')
    for (let i = 0; i < 5; i++) db.sqlite.prepare('INSERT INTO envios (ip) VALUES (?)').run(hash)
    const res = await recibirPedido(armar(), deps())
    expect(res.status).toBe(429)
    expect(pedidos()).toHaveLength(0)
  })

  it('sin base responde 503', async () => {
    expect((await recibirPedido(armar(), deps({ db: undefined }))).status).toBe(503)
  })

  it('sin la tabla pedidos (migración sin aplicar) responde 503 sin-base, no 500', async () => {
    db.sqlite.exec('DROP TABLE pedidos')
    const res = await recibirPedido(armar(), deps())
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ ok: false, error: 'sin-base' })
  })

  it('un cuerpo de más de 8 KB sin content-length también es un 413', async () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ ...valido(), mensaje: 'a'.repeat(MAX_BYTES_PEDIDO) }))
    const flujo = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < bytes.byteLength; i += 1024) c.enqueue(bytes.slice(i, i + 1024))
        c.close()
      }
    })
    const pedido = new Request('https://elegipyme.test/api/pedidos', {
      method: 'POST',
      body: flujo,
      duplex: 'half',
      headers: {
        'content-type': 'application/json',
        'CF-Connecting-IP': '203.0.113.7',
        'cf-turnstile-response': 'token'
      }
    } as RequestInit)
    expect(pedido.headers.get('content-length')).toBeNull()
    const res = await recibirPedido(pedido, deps())
    expect(res.status).toBe(413)
    expect(await campos(res)).toEqual(['formulario'])
    expect(pedidos()).toHaveLength(0)
  })

  it('un cuerpo de más de 8 KB es un 413 y no guarda nada', async () => {
    const grande = JSON.stringify({ ...valido(), mensaje: 'a'.repeat(MAX_BYTES_PEDIDO) })
    const pedido = new Request('https://elegipyme.test/api/pedidos', {
      method: 'POST',
      body: grande,
      headers: {
        'content-type': 'application/json',
        'content-length': String(new TextEncoder().encode(grande).byteLength),
        'CF-Connecting-IP': '203.0.113.7',
        'cf-turnstile-response': 'token'
      }
    })
    const res = await recibirPedido(pedido, deps())
    expect(res.status).toBe(413)
    expect(await campos(res)).toEqual(['formulario'])
    expect(pedidos()).toHaveLength(0)
  })
})

describe('Function /api/pedidos', () => {
  it('sin base responde 503', async () => {
    expect((await onRequestPost({ request: armar(), env: {} })).status).toBe(503)
  })

  it('sin sal para la IP responde 503 aunque haya base', async () => {
    expect((await onRequestPost({ request: armar(), env: { DB: db, TURNSTILE_SECRET: 'x' } })).status).toBe(503)
  })

  it('sin secreto de Turnstile no deja pasar a nadie', async () => {
    expect((await onRequestPost({ request: armar(), env: { DB: db, SAL_IP: 'sal' } })).status).toBe(403)
  })
})
