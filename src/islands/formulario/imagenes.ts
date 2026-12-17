/**
 * Abrir, recortar y achicar imágenes en el navegador, antes de subirlas.
 * Las cuentas del recorte están en src/lib/alta/formulario/recorte.ts.
 */
import type { CajaImagenes } from '../../lib/alta/formulario/guardado'
import { type Recorte, region } from '../../lib/alta/formulario/recorte'
import { COLOR_BLANCO } from '../../styles/colores'

const MAX_BYTES = 25 * 1024 * 1024
const LADO_LOGO = 800
const LADO_FOTO = 1600
export const NO_ABRE = 'No pudimos abrir esta foto. Sacale una captura de pantalla y subí la captura.'
export const MUY_PESADA = 'Esa imagen pesa demasiado. Probá con otra.'

export async function abrirImagen(f: File): Promise<ImageBitmap | { error: string }> {
  if (f.size > MAX_BYTES) return { error: MUY_PESADA }
  try {
    return await createImageBitmap(f)
  } catch {
    // HEIC en una compu sin soporte, o un archivo que no es imagen.
    return { error: NO_ABRE }
  }
}

let formato: 'image/webp' | 'image/png' | undefined
export function formatoSalida(): 'image/webp' | 'image/png' {
  if (!formato) {
    const c = document.createElement('canvas')
    c.width = 1
    c.height = 1
    formato = c.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/png'
  }
  return formato
}

function lienzo(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = ancho
  c.height = alto
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('Sin canvas 2d')
  ctx.imageSmoothingQuality = 'high'
  return [c, ctx]
}

function aBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo armar la imagen'))), formatoSalida(), 0.88)
  )
}

/** El logo recortado, siempre de 800 × 800. */
export function dibujarLogo(img: ImageBitmap, r: Recorte, fondoBlanco: boolean): Promise<Blob> {
  const { sx, sy, lado } = region(r, img.width, img.height)
  const [c, ctx] = lienzo(LADO_LOGO, LADO_LOGO)
  if (fondoBlanco) {
    ctx.fillStyle = COLOR_BLANCO
    ctx.fillRect(0, 0, LADO_LOGO, LADO_LOGO)
  }
  ctx.drawImage(img, sx, sy, lado, lado, 0, 0, LADO_LOGO, LADO_LOGO)
  return aBlob(c)
}

/** La foto con el lado mayor en 1600 como mucho (no se agranda). */
export function achicarFoto(img: ImageBitmap): Promise<Blob> {
  const escala = Math.min(1, LADO_FOTO / Math.max(img.width, img.height))
  const ancho = Math.max(1, Math.round(img.width * escala))
  const alto = Math.max(1, Math.round(img.height * escala))
  const [c, ctx] = lienzo(ancho, alto)
  ctx.drawImage(img, 0, 0, ancho, alto)
  return aBlob(c)
}

/** Sin IndexedDB (modo privado): las imágenes viven mientras la página esté abierta. */
export function cajaEnMemoria(): CajaImagenes {
  const m = new Map<string, Blob>()
  return {
    async poner(clave, b) {
      m.set(clave, b)
    },
    async sacar(clave) {
      return m.get(clave)
    },
    async quitar(clave) {
      m.delete(clave)
    },
    async vaciar() {
      m.clear()
    }
  }
}
