import { describe, expect, it } from 'vitest'
import { onRequestPost } from '../functions/api/solicitudes'
import { crearD1 } from './apoyo/d1-sqlite'

const pedido = () => {
  const form = new FormData()
  form.set('ficha', '{}')
  form.set('privado', '{}')
  return new Request('https://elegipyme.test/api/solicitudes', { method: 'POST', body: form })
}
const caja = { put: async () => undefined, delete: async () => undefined }

const waitUntil = () => undefined

describe('Function /api/solicitudes', () => {
  it('sin base responde 503', async () => {
    const res = await onRequestPost({ request: pedido(), env: {}, waitUntil })
    expect(res.status).toBe(503)
  })

  it('sin sal para la IP responde 503 aunque haya base', async () => {
    const env = { DB: crearD1(), IMAGENES: caja, IMAGENES_URL: 'https://img.test', TURNSTILE_SECRET: 'x' }
    expect((await onRequestPost({ request: pedido(), env, waitUntil })).status).toBe(503)
  })

  it('sin secreto de Turnstile no deja pasar a nadie', async () => {
    const env = { DB: crearD1(), IMAGENES: caja, IMAGENES_URL: 'https://img.test/', SAL_IP: 'sal' }
    expect((await onRequestPost({ request: pedido(), env, waitUntil })).status).toBe(403)
  })
})
