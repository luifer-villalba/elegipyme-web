import { describe, expect, it, vi } from 'vitest'
import { avisarAccion, avisarNueva } from '../src/lib/alta/avisos'

const sitio = { nombre: 'Entre Pymes', url: 'https://entrepymes.com.py' }
const env = {
  RESEND_API_KEY: 're_x',
  AVISOS_DE: 'Entre Pymes <avisos@ejemplo.local>',
  AVISOS_DUENIO: 'duenio@ejemplo.local'
}
const datos = { nombre: 'Chipería Rosa', rubro: 'alimentos', ciudad: 'Luque' }
const privado = { contactoNombre: 'Rosa', contactoEmail: 'rosa@ejemplo.local', ruc: '80012345-6' }
const okFetch = () => vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }))
const destinos = (f: ReturnType<typeof okFetch>) =>
  f.mock.calls.map(([, i]) => JSON.parse(String(i?.body)) as { to: string[]; subject: string })

describe('avisarNueva', () => {
  it('manda al dueño y a la pyme', async () => {
    const f = okFetch()
    await avisarNueva(env, sitio, { id: 'a1', datos, privado, chequeos: {} }, f)
    const d = destinos(f)
    expect(d.map((x) => x.to[0]).sort()).toEqual(['duenio@ejemplo.local', 'rosa@ejemplo.local'])
    expect(d.find((x) => x.to[0] === 'rosa@ejemplo.local')?.subject).toContain('Recibimos')
  })

  it('sin email de la pyme, solo al dueño', async () => {
    const f = okFetch()
    await avisarNueva(env, sitio, { id: 'a1', datos, privado: { contactoNombre: 'Rosa' }, chequeos: {} }, f)
    expect(destinos(f).map((x) => x.to[0])).toEqual(['duenio@ejemplo.local'])
  })
})

describe('avisarAccion', () => {
  const ficha = (o: Record<string, unknown> = {}) => ({ slug: 'chiperia-rosa', datos, privado, eventos: [], ...o })

  it('aprobar manda "aprobamos" a la pyme', async () => {
    const f = okFetch()
    await avisarAccion(env, sitio, ficha(), 'aprobar', f)
    expect(destinos(f)).toEqual([expect.objectContaining({ to: ['rosa@ejemplo.local'] })])
    expect(destinos(f)[0].subject).toContain('Aprobamos')
  })

  it('corrección lleva el motivo del último evento', async () => {
    const f = okFetch()
    const eventos = [
      { accion: 'correccion', detalle: { motivo: 'Viejo' } },
      { accion: 'correccion', detalle: { motivo: 'Falta el horario', nota: 'Poné los sábados.' } }
    ]
    await avisarAccion(env, sitio, ficha({ eventos }), 'correccion', f)
    const [, init] = f.mock.calls[0]
    expect(JSON.parse(String(init?.body)).text).toContain('Falta el horario. Poné los sábados.')
  })

  it('rechazar, verificar o editar no mandan nada', async () => {
    const f = okFetch()
    for (const a of ['rechazar', 'verificar', 'editar']) await avisarAccion(env, sitio, ficha(), a, f)
    expect(f).not.toHaveBeenCalled()
  })

  it('sin email de la pyme no llama a Resend', async () => {
    const f = okFetch()
    await avisarAccion(env, sitio, ficha({ privado: { contactoNombre: 'Rosa' } }), 'aprobar', f)
    expect(f).not.toHaveBeenCalled()
  })
})

describe('sitioDe', () => {
  it('usa PUBLIC_SITE_URL si es https y si no el dominio de siempre', async () => {
    const { sitioDe } = await import('../src/lib/alta/avisos')
    expect(sitioDe({ PUBLIC_SITE_URL: 'https://prueba.entrepymes.com.py/' }).url).toBe(
      'https://prueba.entrepymes.com.py'
    )
    expect(sitioDe({}).url).toBe('https://entrepymes.com.py')
    expect(sitioDe({ PUBLIC_SITE_URL: 'http://x' }).url).toBe('https://entrepymes.com.py')
  })
})
