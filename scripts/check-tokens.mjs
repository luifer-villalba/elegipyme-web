// Falla si aparece un color escrito a mano fuera de los tokens.
//
// Los colores viven en tres lugares, y solo ahí:
// - src/styles/tokens.css   (el CSS: @theme de Tailwind)
// - src/styles/colores.ts   (los que se usan fuera del CSS: Satori, QR, theme-color)
// - src/data/rubros.ts      (los colores y tramas de cada rubro)
//
// Uso: node scripts/check-tokens.mjs   (sale con 1 si encuentra algo)
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('../', import.meta.url))
const PERMITIDOS = new Set(['src/styles/tokens.css', 'src/styles/colores.ts', 'src/data/rubros.ts'])

const REGLAS = {
  'hex suelto': /#[0-9a-fA-F]{3,8}\b/g,
  'rgb/hsl': /\b(?:rgba?|hsla?)\(/g,
  'paleta de Tailwind':
    /\b(?:text|bg|border|ring|fill|stroke|outline|divide|from|to|via)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g,
  'black/white de Tailwind': /\b(?:text|bg|border|ring|fill|stroke)-(?:black|white)\b/g,
  'color arbitrario': /\b(?:bg|text|border|ring|fill|stroke|shadow)-\[[^\]]*(?:#|rgb|hsl)[^\]]*\]/g,
  'texto de menos de 12 px': /\btext-\[(?:[0-9]|1[01])(?:\.\d+)?px\]|font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/g
}

function archivos(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name)
    if (e.isDirectory()) return archivos(ruta)
    return /\.(astro|ts|css|mjs)$/.test(e.name) ? [ruta] : []
  })
}

// Los comentarios pueden citar un hex (por ejemplo, para explicar un token).
function sinComentarios(texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:"'`\\])\/\/.*$/gm, '$1')
}

const problemas = []
for (const archivo of archivos(join(raiz, 'src'))) {
  const rel = relative(raiz, archivo).split('\\').join('/')
  if (PERMITIDOS.has(rel)) continue
  const texto = sinComentarios(readFileSync(archivo, 'utf8'))
  for (const [regla, re] of Object.entries(REGLAS)) {
    for (const m of texto.matchAll(re)) problemas.push(`${rel}: ${regla} → ${m[0]}`)
  }
}

if (problemas.length > 0) {
  console.error(`Colores o tamaños fuera de los tokens (${problemas.length}):\n${problemas.join('\n')}`)
  console.error('\nUsá un token de src/styles/tokens.css. Si falta, agregalo ahí.')
  process.exit(1)
}
console.log('Tokens OK: ningún color suelto fuera de tokens.css, colores.ts y rubros.ts.')
