import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { borradorVacio } from '../src/lib/alta/formulario/borrador'
import { armarFormulario, enviarFicha, leerRespuesta } from '../src/lib/alta/formulario/envio'
import { ENCABEZADO_TURNSTILE, recibirSolicitud } from '../src/lib/alta/recibir'
import type { CajaR2 } from '../src/lib/alta/tipos'
import camposPrivados from '../src/lib/ficha/campos-privados.json'
import { crearD1 } from './apoyo/d1-sqlite'
import { fichaValida, privadoValido } from './apoyo/solicitud'

let png: Blob
beforeAll(async () => {
  const bytes = await sharp({ create: { width: 300, height: 300, channels: 3, background: '#ffffff' } })
    .png()
    .toBuffer()
  png = new Blob([new Uint8Array(bytes)], { type: 'image/png' })
})

function borradorCompleto() {
  const b = borradorVacio()
  const { logo: _logo, ...ficha } = fichaValida()
  b.ficha = ficha
  b.privado = privadoValido()
  b.pies = ['Mesa de chipa']
  return b
}

const caja: CajaR2 = { async put() {}, async delete() {} }

describe('envío del formulario', () => {
  it('el formulario y la Function hablan el mismo idioma: da 201', async () => {
    const form = armarFormulario(borradorCompleto(), png, [png])
    let id = 0
    const pedido = new Request('https://elegipyme.test/api/solicitudes', {
      method: 'POST',
      body: form,
      headers: { [ENCABEZADO_TURNSTILE]: 'token', 'CF-Connecting-IP': '203.0.113.7' }
    })
    const res = await recibirSolicitud(pedido, {
      db: crearD1(),
      imagenes: caja,
      urlImagenes: 'https://img.test',
      verificarTurnstile: async () => true,
      sal: 'sal',
      ahora: () => new Date(),
      nuevoId: () => `id-${++id}`
    })
    const r = leerRespuesta(res.status, await res.json())
    expect(r).toEqual({ ok: true, id: 'id-1' })
  })

  it('la ficha no lleva claves privadas ni URLs de imágenes', () => {
    const form = armarFormulario(borradorCompleto(), png, [png, png])
    const ficha = JSON.parse(String(form.get('ficha')))
    for (const clave of camposPrivados) expect(ficha).not.toHaveProperty(clave)
    expect(ficha).not.toHaveProperty('logo')
    expect(ficha.fotos).toEqual([{ pie: 'Mesa de chipa' }, {}])
    const privado = JSON.parse(String(form.get('privado')))
    expect(privado.contactoNombre).toBe('Rosa Benítez')
    expect(privado).not.toHaveProperty('ruc')
    expect(privado).not.toHaveProperty('cedula')
    const logo = form.get('logo') as File
    expect([logo.name, logo.type]).toEqual(['logo.png', 'image/png'])
    expect(form.getAll('fotos')).toHaveLength(2)
  })

  it('traduce cada código de respuesta', () => {
    const errores = [{ campo: 'frase', mensaje: 'Escribí una frase.' }]
    expect(leerRespuesta(400, { ok: false, errores })).toEqual({ ok: false, mensaje: 'Revisá lo marcado.', errores })
    expect(leerRespuesta(400, {})).toEqual({ ok: false, mensaje: 'Revisá lo marcado.', errores: [] })
    for (const estado of [403, 500]) {
      expect(leerRespuesta(estado, {})).toMatchObject({ ok: false, mensaje: 'No se pudo enviar. Tocá de nuevo.' })
    }
    const grande = [{ campo: 'fotos', mensaje: 'Las imágenes pesan demasiado juntas. Probá con menos fotos.' }]
    expect(leerRespuesta(413, { errores: grande })).toMatchObject({ mensaje: grande[0].mensaje })
    expect(leerRespuesta(429, {})).toMatchObject({
      mensaje: 'Mandaste varias fichas en la última hora. Probá de nuevo más tarde.'
    })
    expect(leerRespuesta(503, {})).toMatchObject({
      mensaje: 'Todavía no estamos recibiendo fichas por acá. Probá más tarde.'
    })
  })

  it('con la red caída no tira y pide tocar de nuevo', async () => {
    const caida = (async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch
    const r = await enviarFicha(caida, new FormData(), 'token')
    expect(r).toEqual({ ok: false, mensaje: 'No se pudo enviar. Tocá de nuevo.', errores: [] })
  })

  it('manda el token en el encabezado que lee la Function', async () => {
    let visto: string | null = null
    const f = (async (_url: string, init: RequestInit) => {
      visto = new Headers(init.headers).get(ENCABEZADO_TURNSTILE)
      return new Response(JSON.stringify({ ok: true, id: 'x' }), { status: 201 })
    }) as unknown as typeof fetch
    expect(await enviarFicha(f, new FormData(), 'tok')).toEqual({ ok: true, id: 'x' })
    expect(visto).toBe('tok')
  })
})
