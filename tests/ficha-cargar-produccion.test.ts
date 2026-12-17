import { describe, expect, it, vi } from 'vitest'

// Un build de Cloudflare en la rama main con PERMITIR_EJEMPLO=1: usa las fichas
// de ejemplo, pero las de muestra nunca se publican.
vi.mock('../src/config', async (original) => ({
  ...(await original<typeof import('../src/config')>()),
  EN_PRODUCCION: true,
  PERMITIR_EJEMPLO: true
}))

const { cargarFichas } = await import('../src/lib/ficha/cargar')

describe('fichas de muestra en producción', () => {
  it('con PERMITIR_EJEMPLO publica las de ejemplo y ninguna de muestra', async () => {
    const r = await cargarFichas({ cfg: null })
    expect(r.fuente).toBe('ejemplo')
    expect(r.fichas).toHaveLength(200)
    expect(r.muestras).toHaveLength(0)
  })
})
