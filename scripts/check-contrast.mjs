// Contraste WCAG AA de los pares texto/fondo que usa el sitio, leído de los
// tokens reales (no de una copia). También controla que los colores que se
// usan fuera del CSS (colores.ts, favicon) sean iguales a sus tokens, y que
// cada rubro tenga contraste AA con texto blanco.
//
// Uso: node scripts/check-contrast.mjs   (sale con 1 si algo no cumple)
import { readFileSync } from 'node:fs'

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8')
const css = leer('src/styles/tokens.css').replace(/\/\*[\s\S]*?\*\//g, '')
const decl = new Map(
  [...css.matchAll(/(--color-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1].replace('--color-', ''), m[2].trim()])
)

function color(nombre, vistos = new Set()) {
  if (vistos.has(nombre)) throw new Error(`Referencia circular: ${nombre}`)
  vistos.add(nombre)
  const v = decl.get(nombre)
  if (!v) throw new Error(`Token inexistente: --color-${nombre}`)
  const ref = v.match(/^var\(--color-([\w-]+)\)$/)
  if (ref) return color(ref[1], vistos)
  if (!/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`--color-${nombre} no es un hex de 6 dígitos: ${v}`)
  return v.toUpperCase()
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contraste(a, b) {
  const [alto, bajo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (alto + 0.05) / (bajo + 0.05)
}

// [texto, fondo, mínimo]. Texto 4,5:1. Bordes de controles e íconos 3:1.
const fondos = ['papel', 'superficie', 'gris', 'beige']
const pares = [
  ...fondos.flatMap((f) => [
    ['texto', f, 4.5],
    ['secundario', f, 4.5],
    ['meta', f, 4.5],
    ['sello', f, 4.5],
    ['borde-control', f, 3]
  ]),
  // Terracota como texto (enlaces) solo sobre papel y blanco.
  ['accion', 'papel', 4.5],
  ['accion', 'superficie', 4.5],
  ['accion-hover', 'papel', 4.5],
  ['sobre-color', 'accion', 4.5],
  ['sobre-color', 'accion-hover', 4.5],
  ['sobre-color', 'whatsapp', 4.5],
  ['sobre-color', 'whatsapp-hover', 4.5],
  ['sobre-color', 'oliva', 4.5],
  ['sobre-color', 'texto', 4.5],
  // Bandas oscuras: texto secundario sobre --color-texto.
  ['sobre-oscuro-suave', 'texto', 4.5],
  ['accion-sobre-oscuro', 'texto', 4.5],
  // Volanta y palabra fuerte en terracota sobre gris y beige.
  ['accion', 'gris', 4.5],
  ['accion', 'beige', 4.5],
  ['texto', 'resaltado', 4.5],
  ['secundario', 'resaltado', 4.5],
  // El rojo de marca es borde (sello) y fondo del logo con tilde blanca: 3:1.
  ['marca', 'superficie', 3],
  ['sobre-color', 'marca', 3]
]

let fallas = 0
const falla = (msg) => {
  fallas++
  console.error(`FALLA ${msg}`)
}

for (const [fg, bg, min] of pares) {
  const v = contraste(color(fg), color(bg))
  if (v < min) falla(`${v.toFixed(2)}:1 (mínimo ${min}) --color-${fg} ${color(fg)} sobre --color-${bg} ${color(bg)}`)
}

// Ningún hex declarado dos veces: un alias se escribe con var().
const porHex = new Map()
for (const [nombre, v] of decl) {
  if (/^#[0-9a-f]{6}$/i.test(v)) porHex.set(v.toUpperCase(), [...(porHex.get(v.toUpperCase()) ?? []), nombre])
}
for (const [hex, nombres] of porHex)
  if (nombres.length > 1) falla(`hex repetido ${hex}: ${nombres.join(', ')} (usá var())`)

// colores.ts: cada constante tiene que ser igual al token que nombra en su comentario.
for (const m of leer('src/styles/colores.ts').matchAll(/=\s*'(#[0-9A-Fa-f]{6})'\s*\/\/\s*--color-([\w-]+)/g)) {
  if (m[1].toUpperCase() !== color(m[2])) falla(`colores.ts: ${m[1]} no es --color-${m[2]} (${color(m[2])})`)
}

// Favicon: rojo de marca y blanco.
const favicon = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8').toUpperCase()
for (const t of ['marca', 'superficie'])
  if (!favicon.includes(color(t))) falla(`public/favicon.svg no usa --color-${t} (${color(t)})`)

// Rubros: texto blanco sobre el color del rubro (portadas y etiqueta).
const rubros = [...leer('src/data/rubros.ts').matchAll(/slug: '([\w-]+)'[\s\S]*?color: '(#[0-9A-Fa-f]{6})'/g)]
if (rubros.length === 0) falla('no se encontraron colores de rubros en src/data/rubros.ts')
const blanco = color('superficie')
const colores = new Set()
for (const [, slug, hex] of rubros) {
  const v = contraste(blanco, hex.toUpperCase())
  if (v < 4.5) falla(`${v.toFixed(2)}:1 blanco sobre el rubro ${slug} ${hex}`)
  if (colores.has(hex.toUpperCase())) falla(`el rubro ${slug} repite el color ${hex}`)
  colores.add(hex.toUpperCase())
}

if (fallas > 0) {
  console.error(`\n${fallas} problema(s) de contraste o de colores.`)
  process.exit(1)
}
console.log(`Contraste OK: ${pares.length} pares y ${rubros.length} rubros cumplen AA.`)
