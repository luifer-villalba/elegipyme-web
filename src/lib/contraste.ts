/**
 * Contraste de color según WCAG 2.x. Funciones puras, sin imports de Node:
 * las usa el test de tokens (tests/contraste.test.ts) y el detector del e2e.
 */

export type Rgb = readonly [number, number, number]

/** "#RRGGBB" o "#RGB" → [r, g, b] de 0 a 255. */
export function hexARgb(hex: string): Rgb {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Color no válido: ${hex}`)
  return [Number.parseInt(h.slice(0, 2), 16), Number.parseInt(h.slice(2, 4), 16), Number.parseInt(h.slice(4, 6), 16)]
}

/** [r, g, b] → "#RRGGBB" en mayúsculas. */
export function rgbAHex(rgb: Rgb): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

function canalLineal(v: number): number {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Luminancia relativa WCAG 2.x (sRGB linealizado con 0,04045). */
export function luminancia(rgb: Rgb): number {
  const [r, g, b] = rgb.map(canalLineal)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Relación de contraste entre dos colores, de 1 a 21. */
export function contraste(a: Rgb | string, b: Rgb | string): number {
  const la = luminancia(typeof a === 'string' ? hexARgb(a) : a)
  const lb = luminancia(typeof b === 'string' ? hexARgb(b) : b)
  const [claro, oscuro] = la > lb ? [la, lb] : [lb, la]
  return (claro + 0.05) / (oscuro + 0.05)
}

/**
 * Igual que `color-mix(in srgb, a p%, b)`: promedio de los valores sRGB sin
 * linealizar. `p` va de 0 a 1. Redondea cada canal al entero más cercano
 * (blanco y negro al 50 % dan #808080, porque 127,5 sube a 128).
 */
export function mezclarSrgb(a: Rgb | string, b: Rgb | string, p: number): Rgb {
  const ra = typeof a === 'string' ? hexARgb(a) : a
  const rb = typeof b === 'string' ? hexARgb(b) : b
  return [0, 1, 2].map((i) => Math.round(ra[i] * p + rb[i] * (1 - p))) as unknown as Rgb
}

/** Color con transparencia `alfa` (0 a 1) puesto encima de un fondo opaco. */
export function componer(frente: Rgb | string, alfa: number, fondo: Rgb | string): Rgb {
  return mezclarSrgb(frente, fondo, alfa)
}
