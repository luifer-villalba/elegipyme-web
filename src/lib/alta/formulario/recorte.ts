/** Cuentas del recorte cuadrado del logo. Sin canvas: las usa la isla para dibujar. */

/** zoom 1 = el lado corto entra entero; x e y = centro del recorte en px de la imagen original. */
export interface Recorte {
  zoom: number
  x: number
  y: number
}

const ZOOM_MIN = 1
const ZOOM_MAX = 4
const PASO_ZOOM = 1.25
const PASO_MOVER = 0.1

const ladoDe = (zoom: number, ancho: number, alto: number) => Math.min(ancho, alto) / zoom

/** Lleva el centro adonde el recorte entra entero en la imagen. */
function encajar(r: Recorte, ancho: number, alto: number): Recorte {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, r.zoom))
  const medio = ladoDe(zoom, ancho, alto) / 2
  const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
  return { zoom, x: entre(r.x, medio, ancho - medio), y: entre(r.y, medio, alto - medio) }
}

export const recorteInicial = (ancho: number, alto: number): Recorte => ({ zoom: 1, x: ancho / 2, y: alto / 2 })

export const acercar = (r: Recorte, ancho: number, alto: number) =>
  encajar({ ...r, zoom: r.zoom * PASO_ZOOM }, ancho, alto)

export const alejar = (r: Recorte, ancho: number, alto: number) =>
  encajar({ ...r, zoom: r.zoom / PASO_ZOOM }, ancho, alto)

/** Un paso = 10 % del lado del recorte. */
export function mover(r: Recorte, dx: -1 | 0 | 1, dy: -1 | 0 | 1, ancho: number, alto: number): Recorte {
  const paso = ladoDe(r.zoom, ancho, alto) * PASO_MOVER
  return encajar({ ...r, x: r.x + dx * paso, y: r.y + dy * paso }, ancho, alto)
}

/** El cuadrado a recortar, siempre dentro de la imagen. */
export function region(r: Recorte, ancho: number, alto: number): { sx: number; sy: number; lado: number } {
  const e = encajar(r, ancho, alto)
  // Con imágenes diminutas y mucho zoom, redondear daría 0.
  const lado = Math.max(1, Math.round(ladoDe(e.zoom, ancho, alto)))
  const sx = Math.min(ancho - lado, Math.max(0, Math.round(e.x - lado / 2)))
  const sy = Math.min(alto - lado, Math.max(0, Math.round(e.y - lado / 2)))
  return { sx, sy, lado }
}

export function nitidez(lado: number): 'bien' | 'justa' | 'chica' {
  if (lado >= 400) return 'bien'
  if (lado >= 200) return 'justa'
  return 'chica'
}

export const MENSAJES_NITIDEZ = {
  justa: 'Tu logo es chico y puede verse borroso. Si tenés uno más grande, subilo. Si no, seguí igual.',
  chica: 'Tu logo es muy chico. Buscá uno más grande o sacale una foto al cartel.'
} as const
