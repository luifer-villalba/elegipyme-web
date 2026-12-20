import { beforeEach, describe, expect, it } from 'vitest'
import { onRequestGet } from '../functions/api/admin/pedidos'
import { onRequestPost } from '../functions/api/admin/pedidos/[id]'
import { atenderPedido, listarPedidos } from '../src/lib/pedidos/panel'
import { linkContacto, pedidoHtml } from '../src/lib/pedidos/vista-panel'
import { crearD1 } from './apoyo/d1-sqlite'

let db: ReturnType<typeof crearD1>

const pedido = (id: string, slug: string, estado: string, creado: string, mensaje: string | null = null) =>
  db.sqlite
    .prepare('INSERT INTO pedidos (id, slug, motivo, mensaje, contacto, estado, creado) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, slug, 'cambio', mensaje, '+595981234567', estado, creado)

beforeEach(() => {
  db = crearD1()
  db.sqlite
    .prepare('INSERT INTO fichas (id, slug, estado, datos) VALUES (?, ?, ?, ?)')
    .run('f1', 'panaderia-dona-rosa', 'aprobada', JSON.stringify({ nombre: 'Panadería Doña Rosa' }))
  pedido('p1', 'panaderia-dona-rosa', 'atendido', '2026-12-19 12:00:00')
  pedido('p2', 'panaderia-dona-rosa', 'nuevo', '2026-12-18 09:00:00', 'Nos mudamos.')
  pedido('p3', 'ficha-que-ya-no-esta', 'nuevo', '2026-12-19 08:00:00')
})

describe('listarPedidos', () => {
  it('trae los nuevos primero (el más reciente arriba), con el nombre y el id de la ficha', async () => {
    const pedidos = await listarPedidos(db)
    expect(pedidos.map((p) => p.id)).toEqual(['p3', 'p2', 'p1'])
    expect(pedidos[1]).toEqual({
      id: 'p2',
      slug: 'panaderia-dona-rosa',
      motivo: 'cambio',
      mensaje: 'Nos mudamos.',
      contacto: '+595981234567',
      estado: 'nuevo',
      creado: '2026-12-18 09:00:00',
      ficha: 'f1',
      nombre: 'Panadería Doña Rosa'
    })
    expect(pedidos[0]).toMatchObject({ ficha: null, nombre: null })
  })

  it('no manda el hash de la IP', async () => {
    const [p] = await listarPedidos(db)
    expect(Object.keys(p)).not.toContain('ip_hash')
  })

  it('sin la tabla pedidos devuelve una lista vacía', async () => {
    db.sqlite.exec('DROP TABLE pedidos')
    expect(await listarPedidos(db)).toEqual([])
  })
})

describe('atenderPedido', () => {
  const estado = (id: string) =>
    (db.sqlite.prepare('SELECT estado FROM pedidos WHERE id = ?').get(id) as { estado: string }).estado

  it('marca el pedido atendido', async () => {
    expect(await atenderPedido(db, 'p2', 'atendido')).toEqual({ estado: 200, cuerpo: { ok: true } })
    expect(estado('p2')).toBe('atendido')
  })

  it('un doble toque da 409 y no cambia nada', async () => {
    expect((await atenderPedido(db, 'p1', 'atendido')).estado).toBe(409)
    expect(estado('p1')).toBe('atendido')
  })

  it('otra acción da 400 y un id que no existe da 404', async () => {
    expect((await atenderPedido(db, 'p2', 'borrar')).estado).toBe(400)
    expect(estado('p2')).toBe('nuevo')
    expect((await atenderPedido(db, 'nada', 'atendido')).estado).toBe(404)
  })

  it('sin la tabla pedidos da 404 en vez de romperse', async () => {
    db.sqlite.exec('DROP TABLE pedidos')
    expect((await atenderPedido(db, 'p2', 'atendido')).estado).toBe(404)
  })
})

describe('Functions /api/admin/pedidos', () => {
  const ctx = (request: Request, env: object = { DB: db }) => ({ request, env, params: { id: 'p2' } })

  it('GET sin Access configurado responde 503 y no muestra pedidos', async () => {
    const r = await onRequestGet(ctx(new Request('https://x.local/api/admin/pedidos')))
    expect(r.status).toBe(503)
    expect(await r.text()).not.toContain('595981234567')
  })

  it('POST sin Access configurado responde 503 y no toca el pedido', async () => {
    const r = await onRequestPost(
      ctx(
        new Request('https://x.local/api/admin/pedidos/p2', {
          method: 'POST',
          body: JSON.stringify({ accion: 'atendido' })
        })
      )
    )
    expect(r.status).toBe(503)
    expect((await listarPedidos(db)).find((p) => p.id === 'p2')?.estado).toBe('nuevo')
  })

  it('con Access configurado pero sin JWT responde 401', async () => {
    const env = { DB: db, ACCESS_EQUIPO: 'equipo', ACCESS_AUD: 'aud', ACCESS_EMAILS: 'duena@ejemplo.com' }
    const r = await onRequestGet(ctx(new Request('https://x.local/api/admin/pedidos'), env))
    expect(r.status).toBe(401)
    expect(r.headers.get('cache-control')).toBe('no-store')
  })
})

describe('pedidoHtml', () => {
  const base = {
    id: 'p2',
    slug: 'panaderia-dona-rosa',
    motivo: 'baja',
    mensaje: '<b>Cerramos</b>',
    contacto: '+595981234567',
    estado: 'nuevo' as const,
    creado: '2026-12-18 09:00:00',
    ficha: 'f1',
    nombre: 'Panadería Doña Rosa'
  }

  it('muestra la pyme, el motivo, la fecha, el mensaje escapado, el contacto y los dos botones', () => {
    const h = pedidoHtml(base)
    expect(h).toContain('Panadería Doña Rosa')
    expect(h).toContain('Pide la baja · 18/12/2026')
    expect(h).toContain('&lt;b&gt;Cerramos&lt;/b&gt;')
    expect(h).toContain('href="https://wa.me/595981234567"')
    expect(h).toContain('data-abrir="f1"')
    expect(h).toContain('data-atender="p2"')
  })

  it('sin ficha no hay "Abrir ficha"; atendido no tiene "Marcar atendido"; sin mensaje no hay párrafo', () => {
    const h = pedidoHtml({ ...base, ficha: null, nombre: null, estado: 'atendido', mensaje: null })
    expect(h).toContain('panaderia-dona-rosa')
    expect(h).toContain('Atendido')
    expect(h).not.toContain('data-abrir')
    expect(h).not.toContain('data-atender')
    expect(h).not.toContain('<div')
    expect(h).not.toContain('whitespace-pre-line')
  })

  it('un email va con mailto', () => {
    expect(linkContacto('ana@ejemplo.com')).toBe('mailto:ana@ejemplo.com')
  })
})
