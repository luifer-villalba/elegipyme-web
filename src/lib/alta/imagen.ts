/**
 * Imágenes que llegan del formulario: tipo real (por la cabecera, no por lo que dice el navegador),
 * peso y medidas. Sin dependencias: corre en Cloudflare.
 */

export const TIPOS_IMAGEN = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' } as const
export type TipoImagen = keyof typeof TIPOS_IMAGEN

export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024
/** Lado en px por debajo del cual el logo se ve borroso en la ficha. */
export const LOGO_MINIMO = 200

export interface Medidas {
  tipo: TipoImagen
  ancho: number
  alto: number
}

const ascii = (b: Uint8Array, desde: number, largo: number) => String.fromCharCode(...b.subarray(desde, desde + largo))

function medirPng(b: Uint8Array, v: DataView): Medidas | undefined {
  const firma = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (b.length < 24 || !firma.every((x, i) => b[i] === x) || ascii(b, 12, 4) !== 'IHDR') return undefined
  return { tipo: 'image/png', ancho: v.getUint32(16), alto: v.getUint32(20) }
}

function medirJpeg(b: Uint8Array, v: DataView): Medidas | undefined {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return undefined
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return undefined
    const marcador = b[i + 1]
    if (marcador === 0xff) {
      i += 1
      continue
    }
    // Marcadores sin largo.
    if (marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd8)) {
      i += 2
      continue
    }
    const esSof = marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)
    if (esSof) return { tipo: 'image/jpeg', alto: v.getUint16(i + 5), ancho: v.getUint16(i + 7) }
    i += 2 + v.getUint16(i + 2)
  }
  return undefined
}

function medirWebp(b: Uint8Array, v: DataView): Medidas | undefined {
  if (b.length < 30 || ascii(b, 0, 4) !== 'RIFF' || ascii(b, 8, 4) !== 'WEBP') return undefined
  const trozo = ascii(b, 12, 4)
  if (trozo === 'VP8 ') {
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return undefined
    return { tipo: 'image/webp', ancho: v.getUint16(26, true) & 0x3fff, alto: v.getUint16(28, true) & 0x3fff }
  }
  if (trozo === 'VP8L') {
    if (b[20] !== 0x2f) return undefined
    const bits = v.getUint32(21, true)
    return { tipo: 'image/webp', ancho: (bits & 0x3fff) + 1, alto: ((bits >> 14) & 0x3fff) + 1 }
  }
  if (trozo === 'VP8X') {
    const ancho = (b[24] | (b[25] << 8) | (b[26] << 16)) + 1
    const alto = (b[27] | (b[28] << 8) | (b[29] << 16)) + 1
    return { tipo: 'image/webp', ancho, alto }
  }
  return undefined
}

/** Tipo y medidas leyendo la cabecera. undefined si no es PNG, JPEG ni WebP, o está rota. */
export function medirImagen(bytes: Uint8Array): Medidas | undefined {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const m = medirPng(bytes, v) ?? medirJpeg(bytes, v) ?? medirWebp(bytes, v)
  return m && m.ancho > 0 && m.alto > 0 ? m : undefined
}

export type ImagenRevisada =
  { ok: true; tipo: TipoImagen; extension: string; ancho: number; alto: number } | { ok: false; mensaje: string }

const esTipoImagen = (t: string): t is TipoImagen => t in TIPOS_IMAGEN

export function revisarImagen(archivo: { type: string; size: number }, bytes: Uint8Array): ImagenRevisada {
  if (!esTipoImagen(archivo.type)) return { ok: false, mensaje: 'Subí la imagen en JPG, PNG o WebP.' }
  if (archivo.size > MAX_BYTES_IMAGEN) {
    return { ok: false, mensaje: 'La imagen pesa más de 10 MB. Probá con una más chica.' }
  }
  const m = medirImagen(bytes)
  if (!m || m.tipo !== archivo.type) return { ok: false, mensaje: 'No pudimos leer la imagen. Probá con otra.' }
  return { ok: true, tipo: m.tipo, extension: TIPOS_IMAGEN[m.tipo], ancho: m.ancho, alto: m.alto }
}
