import { describe, expect, it, vi } from 'vitest'
import { enviarEmail } from '../src/lib/alta/avisos/resend'

const env = { RESEND_API_KEY: 're_prueba', AVISOS_DE: 'Entre Pymes <avisos@ejemplo.local>' }
const email = { asunto: 'Hola', texto: 'Texto', html: '<p>Texto</p>' }

describe('enviarEmail', () => {
  it('sin clave, sin remitente o sin destinatario no llama a nadie', async () => {
    const f = vi.fn()
    expect(await enviarEmail({}, 'a@ejemplo.local', email, f)).toBe('sin-config')
    expect(await enviarEmail({ RESEND_API_KEY: 'x' }, 'a@ejemplo.local', email, f)).toBe('sin-config')
    expect(await enviarEmail(env, undefined, email, f)).toBe('sin-config')
    expect(await enviarEmail(env, '  ', email, f)).toBe('sin-config')
    expect(f).not.toHaveBeenCalled()
  })

  it('manda a Resend con la clave y el cuerpo esperado', async () => {
    const f = vi.fn(async () => new Response('{"id":"1"}', { status: 200 }))
    expect(await enviarEmail(env, 'a@ejemplo.local', email, f)).toBe('enviado')
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.resend.com/emails')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_prueba')
    expect(JSON.parse(String(init.body))).toEqual({
      from: env.AVISOS_DE,
      to: ['a@ejemplo.local'],
      subject: 'Hola',
      text: 'Texto',
      html: '<p>Texto</p>'
    })
  })

  it('las respuestas van a AVISOS_RESPONDER o, si falta, al dueño', async () => {
    const cuerpo = async (e: object) => {
      const f = vi.fn(async () => new Response('{}', { status: 200 }))
      await enviarEmail({ ...env, ...e }, 'a@ejemplo.local', email, f)
      const [, init] = f.mock.calls[0] as unknown as [string, RequestInit]
      return JSON.parse(String(init.body)) as { reply_to?: string }
    }
    expect((await cuerpo({ AVISOS_DUENIO: 'duenio@ejemplo.local' })).reply_to).toBe('duenio@ejemplo.local')
    expect(
      (await cuerpo({ AVISOS_DUENIO: 'duenio@ejemplo.local', AVISOS_RESPONDER: 'gremio@ejemplo.local' })).reply_to
    ).toBe('gremio@ejemplo.local')
  })

  it('un error de Resend o de red devuelve "fallo" y no tira', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await enviarEmail(env, 'a@ejemplo.local', email, async () => new Response('', { status: 422 }))).toBe(
      'fallo'
    )
    expect(
      await enviarEmail(env, 'a@ejemplo.local', email, async () => {
        throw new Error('sin red')
      })
    ).toBe('fallo')
    for (const c of consola.mock.calls) expect(JSON.stringify(c)).not.toContain('a@ejemplo.local')
    consola.mockRestore()
  })
})
