import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/*
 * Estilo A (D-056): crema de fondo y titulares angostos en mayúscula.
 * Lee el CSS como texto: controla que las reglas estén, no cómo se ven.
 */

const sinComentarios = (texto: string) => texto.replace(/\/\*[\s\S]*?\*\//g, '')
const tokens = sinComentarios(readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf-8'))
const global = sinComentarios(readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf-8'))

/** Cuerpo del primer bloque `{ … }` que empieza después de `marca`. */
function bloque(texto: string, marca: string): string {
  const inicio = texto.indexOf(marca)
  if (inicio < 0) throw new Error(`No encontré "${marca}"`)
  const abre = texto.indexOf('{', inicio)
  let nivel = 0
  for (let i = abre; i < texto.length; i++) {
    if (texto[i] === '{') nivel++
    if (texto[i] === '}') nivel--
    if (nivel === 0) return texto.slice(abre + 1, i)
  }
  throw new Error(`Bloque sin cerrar: "${marca}"`)
}

/** Cuerpo de la regla cuyo selector es exactamente `selector`. */
function regla(texto: string, selector: string): string {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = texto.match(new RegExp(`(?:^|[}\\s])${escapado}\\s*\\{([^}]*)\\}`))
  if (!m) throw new Error(`No encontré la regla "${selector}"`)
  return m[1]
}

describe('tokens del estilo A', () => {
  it('ya no existe el degradé del hero', () => {
    expect(tokens).not.toContain('--color-hero-desde')
    expect(tokens).not.toContain('--color-hero-hasta')
  })

  it('la crema vive solo en claro', () => {
    expect(bloque(tokens, '@theme')).toMatch(/--color-crema:\s*#FAF4EE;/)
    expect(bloque(tokens, ':root[data-tema="oscuro"] {')).not.toContain('--color-crema')
  })

  it('el fondo de la página es crema en claro y papel en oscuro', () => {
    expect(bloque(tokens, '@theme')).toMatch(/--color-fondo-pagina:\s*var\(--color-crema\);/)
    expect(bloque(tokens, ':root[data-tema="oscuro"] {')).toMatch(/--color-fondo-pagina:\s*var\(--color-papel\);/)
    expect(regla(global, 'body')).toMatch(/background:\s*var\(--color-fondo-pagina\);/)
  })
})

describe('tipografía del estilo A', () => {
  it('Bricolage se importa con el eje de ancho', () => {
    expect(global).toContain('@import "@fontsource-variable/bricolage-grotesque/wdth.css";')
  })

  it('los titulares van angostos, en mayúscula y apretados', () => {
    const titulares = regla(global, '.titular,\n  .h1,\n  .h2')
    expect(titulares).toMatch(/font-stretch:\s*75%;/)
    expect(titulares).toMatch(/text-transform:\s*uppercase;/)
    expect(titulares).toMatch(/line-height:\s*0\.92;/)
  })

  it('existe .frase en peso 500', () => {
    expect(regla(global, '.frase')).toMatch(/font-weight:\s*500;/)
  })

  it('el <b> de un titular sobre un bloque de color va en sol y sin subrayado', () => {
    const b = regla(global, '.bloque-color :is(.titular, .h1, .h2) b')
    expect(b).toMatch(/color:\s*var\(--color-sol\);/)
    expect(b).toMatch(/text-decoration-line:\s*none;/)
  })
})

/** Reglas sin anidar `selector { cuerpo }` (las de adentro de un @media también). */
function reglas(texto: string): { selector: string; cuerpo: string }[] {
  return [...texto.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), cuerpo: m[2] }))
}

describe('píldoras y sin sombras (estilo A)', () => {
  it('box-shadow solo en .logo-montado y en los :focus-visible', () => {
    const conSombra = reglas(global)
      .filter((r) => /box-shadow\s*:/.test(r.cuerpo))
      .map((r) => r.selector)
      .filter((s) => !s.includes('.logo-montado') && !s.includes(':focus-visible'))
    expect(conSombra).toEqual([])
  })
  it('no quedan tokens de sombra salvo el del logo montado', () => {
    expect(tokens).not.toMatch(/--shadow-(tarjeta|boton|flotante)/)
  })
  it('.boton y .chip son píldoras', () => {
    expect(regla(global, '.boton')).toMatch(/border-radius:\s*999px;/)
    expect(regla(global, '.chip')).toMatch(/border-radius:\s*999px;/)
  })
  it('existen las variantes crema, blanco y borde', () => {
    for (const v of ['.boton-crema', '.boton-blanco', '.boton-borde']) expect(global).toContain(v)
  })
  it('.logo-montado lleva sombra, borde de 3 px y radio de 18 px', () => {
    const r = regla(global, '.logo-montado')
    expect(r).toMatch(/box-shadow:\s*0 4px 14px rgb\(22 19 43 \/ \.18\);/)
    expect(r).toMatch(/border:\s*3px solid var\(--color-superficie\);/)
    expect(r).toMatch(/border-radius:\s*18px;/)
  })
})
