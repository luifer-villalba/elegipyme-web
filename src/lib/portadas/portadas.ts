/**
 * Portadas de las fichas, generadas al compilar.
 *
 * - og: 1200×630, la og:image de la ficha (WhatsApp, Facebook). PNG y no SVG:
 *   los scrapers de Meta no renderizan SVG.
 * - ficha: 1200×480, el encabezado de la ficha (solo color y trama: el texto
 *   ya está en el HTML).
 *
 * Si el socio tiene "Foto (URL)", las dos salen de la foto recortada. Si la
 * foto no se puede bajar, se usa la generada y el build lo avisa.
 *
 * El nombre del archivo lleva un hash del contenido: si cambia el nombre, el
 * rubro o la foto, cambia la URL y WhatsApp no muestra la imagen vieja.
 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import sharp from 'sharp'
import { tramas, rubroPorSlug } from '../../data/rubros'
import { COLOR_BLANCO } from '../../styles/colores'
import { actividad } from '../presentacion'
import type { Socio } from '../ficha/vista'

const VERSION = 1
export const TAMANOS = { og: { ancho: 1200, alto: 630 }, ficha: { ancho: 1200, alto: 480 } } as const
export type TipoPortada = keyof typeof TAMANOS

const require = createRequire(import.meta.url)
const fuente = (peso: number) =>
  readFile(require.resolve(`@fontsource/manrope/files/manrope-latin-${peso}-normal.woff`))
let fuentes: Promise<{ name: string; data: Buffer; weight: 600 | 700 | 800; style: 'normal' }[]> | undefined
export function cargarFuentes() {
  fuentes ??= Promise.all(
    ([600, 700, 800] as const).map(async (weight) => ({
      name: 'Manrope',
      data: await fuente(weight),
      weight,
      style: 'normal' as const
    }))
  )
  return fuentes
}

/* ---------- Foto del socio ---------- */

const fotos = new Map<string, Promise<Buffer | undefined>>()
export const avisosPortadas: string[] = []

/** Baja la foto una sola vez por build. undefined si no se pudo (con aviso). */
export function fotoDe(s: Socio): Promise<Buffer | undefined> {
  if (!s.foto) return Promise.resolve(undefined)
  const url = s.foto
  if (!fotos.has(url)) {
    fotos.set(
      url,
      (async () => {
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          const buffer = Buffer.from(await r.arrayBuffer())
          await sharp(buffer).metadata()
          return buffer
        } catch (error) {
          const aviso = `${s.nombre}: no se pudo usar la foto ${url} (${(error as Error).message}). Se usa la portada generada.`
          avisosPortadas.push(aviso)
          console.warn(`[portadas] ${aviso}`)
          return undefined
        }
      })()
    )
  }
  return fotos.get(url) as Promise<Buffer | undefined>
}

/* ---------- Rutas ---------- */

function hash(s: Socio, conFoto: boolean): string {
  const clave = JSON.stringify([VERSION, s.nombre, s.rubro, actividad(s), s.ciudad, s.socia, conFoto ? s.foto : null])
  return createHash('sha1').update(clave).digest('hex').slice(0, 8)
}

/** Ruta pública de una portada. Async porque depende de si la foto se pudo bajar. */
export async function rutaPortada(s: Socio, tipo: TipoPortada): Promise<string> {
  const conFoto = (await fotoDe(s)) !== undefined
  const ext = conFoto ? 'jpg' : 'png'
  return `/portadas/${s.slug}-${tipo}-${hash(s, conFoto)}.${ext}`
}

/* ---------- Dibujo ---------- */

export function svgTrama(clave: keyof typeof tramas, ancho: number, alto: number): string {
  return `<defs><pattern id="t" width="120" height="120" patternUnits="userSpaceOnUse">${tramas[clave]}</pattern></defs><rect width="${ancho}" height="${alto}" fill="url(#t)" opacity="0.22"/>`
}

export type Nodo = { type: string; props: { style?: Record<string, unknown>; children?: unknown } }
export const el = (type: string, style: Record<string, unknown>, children?: unknown): Nodo => ({
  type,
  props: { style, children }
})

function tamanoNombre(nombre: string): number {
  if (nombre.length <= 22) return 76
  if (nombre.length <= 34) return 62
  if (nombre.length <= 50) return 50
  return 42
}

async function capaTexto(s: Socio, ancho: number, alto: number): Promise<string> {
  const rubro = rubroPorSlug(s.rubro)
  const linea = [actividad(s), s.ciudad].filter(Boolean).join(' · ')
  // El bloque de texto lleva el color del rubro de fondo: tapa la trama y el
  // contraste queda el del color plano (AA, controlado por check-contrast).
  const bloque = el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 22,
      // 44 de margen + 28 de relleno = el texto queda a 72 px del borde.
      position: 'absolute',
      left: 44,
      bottom: 44,
      padding: 28,
      maxWidth: ancho - 88,
      backgroundColor: rubro.color
    },
    [
      el(
        'div',
        {
          display: 'flex',
          border: `3px solid ${COLOR_BLANCO}`,
          borderRadius: 4,
          padding: '8px 14px',
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 2,
          color: COLOR_BLANCO
        },
        s.socia ? `SOCIO ASOMIPYMES · ${rubro.corto.toUpperCase()}` : rubro.corto.toUpperCase()
      ),
      el(
        'div',
        { display: 'flex', fontSize: tamanoNombre(s.nombre), fontWeight: 800, lineHeight: 1.08, color: COLOR_BLANCO },
        s.nombre
      ),
      ...(linea ? [el('div', { display: 'flex', fontSize: 32, fontWeight: 600, color: COLOR_BLANCO }, linea)] : [])
    ]
  )
  const raiz = el('div', { display: 'flex', position: 'relative', width: ancho, height: alto }, [bloque])
  return satori(raiz as unknown as Parameters<typeof satori>[0], {
    width: ancho,
    height: alto,
    fonts: await cargarFuentes()
  })
}

async function generada(s: Socio, tipo: TipoPortada): Promise<Buffer> {
  const { ancho, alto } = TAMANOS[tipo]
  const rubro = rubroPorSlug(s.rubro)
  const texto = tipo === 'og' ? await capaTexto(s, ancho, alto) : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}"><rect width="${ancho}" height="${alto}" fill="${rubro.color}"/>${svgTrama(rubro.trama, ancho, alto)}${texto}</svg>`
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: ancho } }).render().asPng()
  // resvg no comprime fuerte: sharp lo baja a paleta, que para color plano y trama alcanza.
  return sharp(png).png({ palette: true, compressionLevel: 9 }).toBuffer()
}

/** El archivo de la portada: la foto recortada (JPEG) o la generada (PNG). */
export async function archivoPortada(s: Socio, tipo: TipoPortada): Promise<Buffer> {
  const foto = await fotoDe(s)
  if (!foto) return generada(s, tipo)
  const { ancho, alto } = TAMANOS[tipo]
  return sharp(foto)
    .rotate()
    .resize(ancho, alto, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 80 })
    .toBuffer()
}
