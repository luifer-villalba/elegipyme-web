import { afterEach, describe, expect, it, vi } from 'vitest'
import { fichaValida } from './apoyo/solicitud'

/**
 * En Cloudflare Workers, la hora al cargar el módulo es 1970: el año tope de "desde"
 * no puede calcularse ahí, porque rechazaría cualquier año real.
 */
describe('año de "desde" en el servidor', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.resetModules()
  })

  it('acepta el año pasado aunque el módulo se cargue con el reloj en 1970', async () => {
    vi.useFakeTimers({ now: 0 })
    vi.resetModules()
    const { fichaSchema } = await import('../src/lib/ficha/esquema')
    vi.useRealTimers()
    const anio = new Date().getFullYear()
    expect(fichaSchema.safeParse({ ...fichaValida(), desde: anio - 1 }).success).toBe(true)
    expect(fichaSchema.safeParse({ ...fichaValida(), desde: anio + 1 }).success).toBe(false)
  })
})
