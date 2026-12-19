import type { Page } from '@playwright/test'

/**
 * Detector de contraste en el navegador (parte 9, modo oscuro).
 *
 * `page.evaluate` no puede importar módulos, así que la fórmula y el lector de colores están
 * acá como funciones sueltas, sin nada de afuera, y se mandan al navegador como texto.
 * La fórmula es una copia de `src/lib/contraste.ts`: `tests/contraste-detector.test.ts`
 * controla que las dos den lo mismo.
 */

export type ColorRgba = [number, number, number, number]

export interface ProblemaContraste {
  ruta: string
  selector: string
  texto: string
  color: string
  fondo: string
  contraste: number
  minimo: number
}

/** Contraste WCAG 2.x entre dos colores [r, g, b] de 0 a 255 (copia de src/lib/contraste.ts). */
export function contrasteRgb(a: number[], b: number[]): number {
  const lineal = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const lum = (x: number[]) => 0.2126 * lineal(x[0]) + 0.7152 * lineal(x[1]) + 0.0722 * lineal(x[2])
  const la = lum(a)
  const lb = lum(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * Lee lo que devuelve `getComputedStyle`: `rgb(r, g, b)`, `rgba(r, g, b, a)`, `rgb(r g b / a)`
 * y `color(srgb r g b / a)` (así devuelve Chrome los `color-mix`). Da [r, g, b, a] con r, g, b
 * de 0 a 255 y a de 0 a 1, o null si no lo entiende.
 */
export function leerColor(css: string): ColorRgba | null {
  const s = css.trim().toLowerCase()
  if (s === 'transparent') return [0, 0, 0, 0]
  const num = (t: string) => (t.endsWith('%') ? Number.parseFloat(t) / 100 : Number.parseFloat(t))
  const srgb = s.match(/^color\(srgb\s+([^)]*)\)$/)
  if (srgb) {
    const [canales, alfa] = srgb[1].split('/')
    const v = canales.trim().split(/\s+/).map(num)
    if (v.length !== 3 || v.some(Number.isNaN)) return null
    return [v[0] * 255, v[1] * 255, v[2] * 255, alfa === undefined ? 1 : num(alfa.trim())]
  }
  const rgb = s.match(/^rgba?\(([^)]*)\)$/)
  if (rgb) {
    const partes = rgb[1].includes(',') ? rgb[1].split(',') : rgb[1].replace('/', ' ').split(/\s+/)
    const v = partes.map((p) => p.trim()).filter(Boolean)
    if (v.length < 3) return null
    const canal = (t: string) => (t.endsWith('%') ? (Number.parseFloat(t) / 100) * 255 : Number.parseFloat(t))
    const a = v[3] === undefined ? 1 : num(v[3])
    const r: ColorRgba = [canal(v[0]), canal(v[1]), canal(v[2]), a]
    return r.some(Number.isNaN) ? null : r
  }
  return null
}

/**
 * Corre en el navegador. Recibe la fórmula y el lector como funciones (van como texto) y
 * devuelve los problemas de la página. No usa nada de afuera de su cuerpo.
 */
function detectar(
  contraste: (a: number[], b: number[]) => number,
  leer: (css: string) => ColorRgba | null
): Omit<ProblemaContraste, 'ruta'>[] {
  const problemas: Omit<ProblemaContraste, 'ruta'>[] = []
  // Pone `frente` (con su alfa) encima de `fondo` opaco, como color-mix in srgb.
  const poner = (frente: ColorRgba, fondo: number[]) =>
    [0, 1, 2].map((i) => frente[i] * frente[3] + fondo[i] * (1 - frente[3]))
  const corto = (el: Element) => {
    const tag = el.tagName.toLowerCase()
    if (el.id) return `${tag}#${el.id}`
    const clases = [...el.classList].filter((c) => !c.includes(':') && !c.includes('[')).slice(0, 2)
    return clases.length ? `${tag}.${clases.join('.')}` : tag
  }
  const hex = (c: number[]) =>
    `#${c
      .slice(0, 3)
      .map((v) => Math.round(v).toString(16).padStart(2, '0'))
      .join('')}`.toUpperCase()

  for (const el of document.body.querySelectorAll('*')) {
    if (!(el instanceof HTMLElement)) continue
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'OPTION'].includes(el.tagName)) continue
    const propio = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
    if (!propio) continue
    if (el.closest('[aria-hidden="true"], .solo-lectores')) continue
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const caja = el.getBoundingClientRect()
    if (caja.width <= 0 || caja.height <= 0) continue

    // ¿Hay una imagen debajo del texto? Entonces no se puede medir: se saltea.
    const cx = Math.min(Math.max(caja.left + caja.width / 2, 0), innerWidth - 1)
    const cy = caja.top + caja.height / 2
    let imagenDebajo = false
    if (cy >= 0 && cy < innerHeight) {
      imagenDebajo = document
        .elementsFromPoint(cx, cy)
        .some((o) => ['IMG', 'PICTURE', 'VIDEO', 'CANVAS'].includes(o.tagName) && !el.contains(o))
    }
    if (imagenDebajo) continue

    // Sube por los ancestros juntando fondos hasta el primero opaco.
    const capas: ColorRgba[] = []
    let conImagen = false
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (cs.backgroundImage !== 'none') {
        conImagen = true
        break
      }
      const bg = leer(cs.backgroundColor)
      if (bg && bg[3] > 0) {
        capas.push(bg)
        if (bg[3] >= 1) break
      }
    }
    if (conImagen) continue
    let fondo: number[] = [255, 255, 255]
    for (let i = capas.length - 1; i >= 0; i--) fondo = poner(capas[i], fondo)

    const cs = getComputedStyle(el)
    const color = leer(cs.color)
    if (!color) continue
    const frente = poner(color, fondo)
    const c = contraste(frente, fondo)
    const px = Number.parseFloat(cs.fontSize)
    const peso = Number.parseInt(cs.fontWeight, 10)
    const grande = px >= 24 || (px >= 18.66 && peso >= 700)
    const minimo = grande ? 3 : 4.5
    if (c < minimo) {
      const padre = el.parentElement ? `${corto(el.parentElement)} > ` : ''
      problemas.push({
        selector: padre + corto(el),
        texto: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
        color: hex(frente),
        fondo: hex(fondo),
        contraste: Math.round(c * 100) / 100,
        minimo
      })
    }
  }
  return problemas
}

/** Revisa el contraste de todo el texto visible de la página. Devuelve la lista de problemas. */
export async function revisarContraste(page: Page): Promise<ProblemaContraste[]> {
  const ruta = new URL(page.url()).pathname + new URL(page.url()).search
  // String: así las funciones viajan como texto y no dependen de nada de este módulo.
  const lista = (await page.evaluate(`(${detectar})(${contrasteRgb}, ${leerColor})`)) as Omit<
    ProblemaContraste,
    'ruta'
  >[]
  return lista.map((p) => ({ ruta, ...p }))
}

/** Tabla legible para el mensaje de error. */
export function tablaProblemas(problemas: ProblemaContraste[]): string {
  return problemas
    .map(
      (p) => `${p.ruta}  ${p.selector}  "${p.texto}"  ${p.color} sobre ${p.fondo}  ${p.contraste}:1 (pide ${p.minimo})`
    )
    .join('\n')
}
