import { expect, type Page } from '@playwright/test'

/**
 * Detector de contraste en el navegador (parte 9, modo oscuro).
 *
 * `page.evaluate` no puede importar módulos, así que la fórmula y el lector de colores están
 * acá como funciones sueltas, sin nada de afuera, y se mandan al navegador como texto.
 * La fórmula es una copia de `src/lib/contraste.ts`: `tests/contraste-detector.test.ts`
 * controla que las dos den lo mismo.
 *
 * Qué NO mide (no es cobertura total):
 * - Texto sin nodo de texto propio: el valor y el `placeholder` de `input` y `textarea`.
 * - Estados `:hover`, `:focus` y `:active`: mide la página como está, sin pasar el mouse.
 * - Texto sobre una imagen (`img`, `picture`, `video`, `canvas` o un `url(…)` de fondo).
 * - Pseudoelementos (`::before`, `::after`) y hermanos posicionados encima o debajo.
 * Con un degradé de fondo mide contra cada color del degradé y se queda con el peor.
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
 * Saca los colores de un `background-image` calculado que tiene solo degradés. Devuelve los
 * colores como texto (para pasarlos por `leerColor`), o null si hay una imagen (`url(…)`),
 * que no se puede medir. Un color que `leerColor` no entiende vuelve igual, y el detector lo
 * marca como problema en vez de saltearlo.
 */
export function coloresDelDegrade(css: string): string[] | null {
  const s = css.trim().toLowerCase()
  if (s === 'none' || s === '') return []
  if (s.includes('url(')) return null
  return s.match(/(?:rgba?|color|hsla?|hwb|lab|lch|oklab|oklch)\([^)]*\)|transparent/g) ?? []
}

/**
 * Corre en el navegador (se exporta solo para probarlo con un DOM de mentira en
 * `tests/contraste-detector.test.ts`). Recibe la fórmula y los lectores como funciones (van como texto) y
 * devuelve los problemas de la página. No usa nada de afuera de su cuerpo.
 */
export function detectar(
  contraste: (a: number[], b: number[]) => number,
  leer: (css: string) => ColorRgba | null,
  degrade: (css: string) => string[] | null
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

    // Sube por los ancestros juntando capas de fondo hasta la primera opaca. Cada capa es la
    // lista de colores que puede haber en ese punto: uno solo para un fondo liso, uno por
    // color para un degradé (que va encima del background-color del mismo elemento).
    const capas: ColorRgba[][] = []
    let conImagen = false
    let ilegible = ''
    const opaca = (capa: ColorRgba[]) => capa.every((c) => c[3] >= 1)
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      const textos = degrade(cs.backgroundImage)
      if (textos === null) {
        conImagen = true
        break
      }
      if (textos.length) {
        const colores = textos.map(leer)
        const malo = textos.find((_, i) => !colores[i])
        if (malo) {
          ilegible = malo
          break
        }
        capas.push(colores as ColorRgba[])
        if (opaca(capas[capas.length - 1])) break
      }
      const bg = leer(cs.backgroundColor)
      if (bg && bg[3] > 0) {
        capas.push([bg])
        if (bg[3] >= 1) break
      }
    }
    if (conImagen) continue

    const cs = getComputedStyle(el)
    const color = leer(cs.color)
    if (!color) continue
    const px = Number.parseFloat(cs.fontSize)
    const peso = Number.parseInt(cs.fontWeight, 10)
    const grande = px >= 24 || (px >= 18.66 && peso >= 700)
    const minimo = grande ? 3 : 4.5
    const padre = el.parentElement ? `${corto(el.parentElement)} > ` : ''
    const texto = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
    if (ilegible) {
      // Un degradé con un color que no se sabe leer: se marca, no se saltea.
      problemas.push({ selector: padre + corto(el), texto, color: cs.color, fondo: ilegible, contraste: 0, minimo })
      continue
    }

    // Todos los fondos posibles, de abajo (blanco de la página) hacia arriba; el peor manda.
    let fondos: number[][] = [[255, 255, 255]]
    for (let i = capas.length - 1; i >= 0; i--) fondos = fondos.flatMap((f) => capas[i].map((c) => poner(c, f)))
    let fondo = fondos[0]
    let frente = poner(color, fondo)
    let c = contraste(frente, fondo)
    for (const f of fondos.slice(1)) {
      const fr = poner(color, f)
      const cf = contraste(fr, f)
      if (cf < c) {
        c = cf
        fondo = f
        frente = fr
      }
    }
    if (c < minimo) {
      problemas.push({
        selector: padre + corto(el),
        texto,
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
  const lista = (await page.evaluate(`(${detectar})(${contrasteRgb}, ${leerColor}, ${coloresDelDegrade})`)) as Omit<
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

/**
 * Mide la pantalla como está, pero en oscuro, dentro de un flujo que corre en claro (alta,
 * panel): pasa a oscuro, espera que terminen las transiciones, mide y vuelve a claro.
 * El oscuro es a elección (D-052): se prende con data-tema="oscuro" en <html>, como lo deja
 * el botón del pie, sin recargar la página (el flujo tiene datos cargados).
 * Falla con la tabla de problemas si hay alguno.
 */
export async function contrasteEnOscuro(page: Page, paso: string): Promise<void> {
  await page.evaluate(() => {
    document.documentElement.dataset.tema = 'oscuro'
  })
  // Si el atributo dejara de colgar los tokens, mediría el claro y pasaría sin avisar.
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--color-papel').trim().toLowerCase()
    )
  ).toBe('#121022')
  // Hasta 1 s: una transición que no corre (fuera de pantalla, en pausa) no termina nunca.
  await page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a instanceof CSSTransition)
          .map((a) => a.finished.catch(() => undefined))
      ),
      new Promise((listo) => setTimeout(listo, 1000))
    ])
  )
  const problemas = await revisarContraste(page)
  await page.evaluate(() => {
    delete document.documentElement.dataset.tema
  })
  expect(problemas, `Texto con poco contraste en oscuro (${paso}):\n${tablaProblemas(problemas)}`).toEqual([])
}
