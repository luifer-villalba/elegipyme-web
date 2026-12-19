import { describe, expect, it } from 'vitest'
import { cargarFichas } from '../src/lib/ficha/cargar'
import { type ConfigD1, configD1, SQL_PUBLICADAS } from '../src/lib/ficha/d1'

const cfg: ConfigD1 = { cuenta: 'cuenta', base: 'base', token: 'token' }

function fila(slug: string, datos: Record<string, unknown> = { nombre: `Pyme ${slug}`, rubro: 'alimentos' }) {
  return { id: `id-${slug}`, slug, socia: 1, verificada: 0, nivel: null, datos: JSON.stringify(datos) }
}

/** Un fetch falso que contesta como la API de D1 y guarda lo que se le mandó. */
function d1Falso(filas: unknown[], estado = 200, cuerpo?: unknown) {
  const pedidos: { url: string; init: RequestInit }[] = []
  const f = (async (url: string, init: RequestInit) => {
    pedidos.push({ url, init })
    const json = cuerpo ?? { success: true, errors: [], result: [{ results: filas, success: true }] }
    return new Response(JSON.stringify(json), { status: estado })
  }) as unknown as typeof fetch
  return { f, pedidos }
}

describe('configD1', () => {
  it('sin ninguna variable no hay D1', () => {
    expect(configD1({})).toBeUndefined()
  })

  it('a medias frena el build y nombra lo que falta', () => {
    expect(() => configD1({ D1_DATABASE_ID: 'x' })).toThrow(/D1_TOKEN_LECTURA/)
    expect(() => configD1({ D1_DATABASE_ID: 'x' })).toThrow(/CF_ACCOUNT_ID/)
  })

  it('con las tres arma la configuración', () => {
    expect(configD1({ CF_ACCOUNT_ID: 'c', D1_DATABASE_ID: 'b', D1_TOKEN_LECTURA: 't' })).toEqual({
      cuenta: 'c',
      base: 'b',
      token: 't'
    })
  })
})

describe('cargarFichas', () => {
  it('sin D1 lee las 200 fichas de ejemplo', async () => {
    const r = await cargarFichas({ cfg: null })
    expect(r.fuente).toBe('ejemplo')
    expect(r.fichas).toHaveLength(200)
  })

  it('si una fila de D1 trae datos que no son JSON, frena el build y nombra la ficha', async () => {
    const mala = { ...fila('rota'), datos: 'no es json {' }
    const { f } = d1Falso([fila('pan-rosa'), mala])
    await expect(cargarFichas({ cfg, f })).rejects.toThrow('La ficha "rota" tiene datos que no son JSON.')
  })

  it('con D1 trae las fichas aprobadas', async () => {
    const { f, pedidos } = d1Falso([fila('pan-rosa'), fila('chipa-mary')])
    const r = await cargarFichas({ cfg, f })
    expect(r.fuente).toBe('d1')
    expect(r.fichas).toHaveLength(2)
    expect(r.fichas[0].socia).toBe(true)
    expect(r.fichas[0].verificada).toBe(false)
    expect(pedidos[0].url).toBe('https://api.cloudflare.com/client/v4/accounts/cuenta/d1/database/base/query')
    expect(new Headers(pedidos[0].init.headers).get('Authorization')).toBe('Bearer token')
    expect(JSON.parse(String(pedidos[0].init.body))).toEqual({ sql: SQL_PUBLICADAS, params: [] })
  })

  it('la consulta nunca lee los datos privados', () => {
    expect(SQL_PUBLICADAS).not.toContain('privados')
    expect(SQL_PUBLICADAS).toContain("estado = 'aprobada'")
  })

  it('si D1 contesta 500, el build falla', async () => {
    const { f } = d1Falso([], 500)
    await expect(cargarFichas({ cfg, f })).rejects.toThrow(/500/)
  })

  it('si D1 contesta con errores, el build falla con el mensaje', async () => {
    const { f } = d1Falso([], 200, { success: false, errors: [{ message: 'no such table' }] })
    await expect(cargarFichas({ cfg, f })).rejects.toThrow(/no such table/)
  })

  it('una ficha inválida frena el build y nombra su slug', async () => {
    const { f } = d1Falso([fila('sin-rubro', { nombre: 'Sin rubro' })])
    await expect(cargarFichas({ cfg, f })).rejects.toThrow(/sin-rubro/)
  })

  it('slugs repetidos o reservados frenan el build', async () => {
    await expect(cargarFichas({ cfg, f: d1Falso([fila('igual'), fila('igual')]).f })).rejects.toThrow(/igual/)
    await expect(cargarFichas({ cfg, f: d1Falso([fila('buscar')]).f })).rejects.toThrow(/buscar/)
  })

  it('sin ninguna ficha aprobada, el build falla', async () => {
    await expect(cargarFichas({ cfg, f: d1Falso([]).f })).rejects.toThrow(/ninguna ficha/)
  })
})

describe('en producción', () => {
  it('sin D1 frena el build en vez de publicar las fichas de ejemplo', async () => {
    await expect(cargarFichas({ cfg: null, produccion: true })).rejects.toThrow(/PERMITIR_EJEMPLO/)
  })

  it('fuera de producción usa las de ejemplo', async () => {
    expect((await cargarFichas({ cfg: null, produccion: false })).fuente).toBe('ejemplo')
  })
})

describe('fichas de muestra', () => {
  it('fuera de producción, con las de ejemplo, trae las 4 muestras aparte', async () => {
    const r = await cargarFichas({ cfg: null, conMuestra: true })
    expect(r.fuente).toBe('ejemplo')
    expect(r.fichas).toHaveLength(200)
    expect(r.muestras).toHaveLength(4)
    for (const m of r.muestras) expect(m.slug).toMatch(/^muestra-/)
  })

  it('con conMuestra en false no trae ninguna', async () => {
    expect((await cargarFichas({ cfg: null, conMuestra: false })).muestras).toHaveLength(0)
  })

  it('con D1 no trae ninguna aunque se pidan', async () => {
    const r = await cargarFichas({ cfg, f: d1Falso([fila('pan-rosa')]).f, conMuestra: true })
    expect(r.fuente).toBe('d1')
    expect(r.muestras).toHaveLength(0)
  })

  it('fuera de producción las trae por defecto', async () => {
    // conMuestra arranca en !EN_PRODUCCION; producción está en ficha-cargar-produccion.test.ts.
    expect((await cargarFichas({ cfg: null, produccion: false })).muestras).toHaveLength(4)
  })
})

describe('consultarD1', () => {
  it('corta el pedido si D1 no contesta', async () => {
    const { f, pedidos } = d1Falso([fila('una')])
    await cargarFichas({ cfg, f })
    expect(pedidos[0].init.signal).toBeInstanceOf(AbortSignal)
  })
})
