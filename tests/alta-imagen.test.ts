import sharp, { type Sharp } from 'sharp'
import { describe, expect, it } from 'vitest'
import { MAX_BYTES_IMAGEN, medirImagen, revisarImagen } from '../src/lib/alta/imagen'

const lienzo = () => sharp({ create: { width: 300, height: 150, channels: 3, background: '#ffffff' } })
const bytes = async (s: Sharp) => new Uint8Array(await s.toBuffer())

describe('medirImagen', () => {
  it.each([
    ['png', 'image/png', () => lienzo().png()],
    ['jpeg', 'image/jpeg', () => lienzo().jpeg()],
    ['webp', 'image/webp', () => lienzo().webp()],
    ['webp sin pérdida', 'image/webp', () => lienzo().webp({ lossless: true })]
  ])('lee %s', async (_, tipo, armar) => {
    expect(medirImagen(await bytes(armar()))).toEqual({ tipo, ancho: 300, alto: 150 })
  })

  it('lee un webp extendido (con transparencia)', async () => {
    const s = sharp({ create: { width: 300, height: 150, channels: 4, background: '#ffffff80' } }).webp()
    expect(medirImagen(await bytes(s))).toEqual({ tipo: 'image/webp', ancho: 300, alto: 150 })
  })

  it('bytes que no son una imagen no se miden', () => {
    expect(medirImagen(new Uint8Array(200).map((_, i) => (i * 37) % 251))).toBeUndefined()
    expect(medirImagen(new Uint8Array(0))).toBeUndefined()
  })
})

describe('revisarImagen', () => {
  it('acepta un png que dice ser png', async () => {
    const b = await bytes(lienzo().png())
    expect(revisarImagen({ type: 'image/png', size: b.length }, b)).toEqual({
      ok: true,
      tipo: 'image/png',
      extension: 'png',
      ancho: 300,
      alto: 150
    })
  })

  it('un png que dice ser jpeg no pasa', async () => {
    const b = await bytes(lienzo().png())
    expect(revisarImagen({ type: 'image/jpeg', size: b.length }, b)).toEqual({
      ok: false,
      mensaje: 'No pudimos leer la imagen. Probá con otra.'
    })
  })

  it('un gif no pasa', () => {
    expect(revisarImagen({ type: 'image/gif', size: 10 }, new Uint8Array(10))).toEqual({
      ok: false,
      mensaje: 'Subí la imagen en JPG, PNG o WebP.'
    })
  })

  it('más de 10 MB no pasa', async () => {
    const b = await bytes(lienzo().png())
    expect(revisarImagen({ type: 'image/png', size: MAX_BYTES_IMAGEN + 1 }, b)).toEqual({
      ok: false,
      mensaje: 'La imagen pesa más de 10 MB. Probá con una más chica.'
    })
  })
})
