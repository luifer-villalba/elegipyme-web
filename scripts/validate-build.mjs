// Validación del sitio ya compilado (dist/). Corre en CI y conviene correrla
// también en el deploy de Cloudflare: si falla, queda publicado el sitio anterior.
//
// Controla:
// - Links internos: todo href/src que empieza con / existe en dist/ o en _redirects.
// - Fichas sin campos vacíos visibles: nada de "—", "Sin datos", "undefined",
//   elementos vacíos ni links a medio armar.
// - Ninguna sección section[aria-labelledby] con el título y nada más
//   (scripts/secciones-vacias.mjs).
// - Slugs únicos y ninguno reservado.
// - Un solo canonical por página, JSON-LD válido y LocalBusiness completo en
//   cada ficha, og:image que existe.
// - /build-info.json con commit y fecha.
// - Fichas de muestra (data-muestra): con noindex, fuera del sitemap y de
//   slugs.json, y ninguna en un build de producción (build-info.json).
// - Notas del blog en borrador (data-borrador): con noindex, fuera del sitemap y
//   de llms.txt, y ninguna en un build de producción. Tampoco su tarjeta en /blog
//   (data-tarjeta-borrador) ni, en producción, una imagen de
//   src/content/blog/imagenes/ en dist/_astro que ninguna página use.
// - Ningún dato privado: ninguna clave de src/lib/ficha/campos-privados.json ni de
//   src/lib/pedidos/campos-privados.json aparece en el HTML, JSON, XML, vCard, texto ni Markdown de dist/.
// - Datos abiertos: datos/fichas.json coherente (cantidad, sin muestras, sin
//   null ni ""), un .md por socio, llms*.txt con links que existen y páginas de
//   ciudad con al menos 3 tarjetas.
//
// Uso: node scripts/validate-build.mjs  (DIST_DIR=carpeta para validar otra distinta de dist/;
// IMAGENES_BLOG_DIR=carpeta para otra distinta de src/content/blog/imagenes/, en los tests)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seccionesVacias } from './secciones-vacias.mjs'

const dist = process.env.DIST_DIR
  ? resolve(process.env.DIST_DIR) + sep
  : fileURLToPath(new URL('../dist/', import.meta.url))
if (!existsSync(dist)) {
  console.error('No existe dist/: corré pnpm build antes.')
  process.exit(1)
}

const errores = []
const error = (msg) => errores.push(msg)

function archivos(dir, extensiones) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) return archivos(ruta, extensiones)
    return extensiones.some((ext) => nombre.endsWith(ext)) ? [ruta] : []
  })
}
const html = (dir) => archivos(dir, ['.html'])

const paginas = html(dist)
const rel = (ruta) => `/${relative(dist, ruta).split('\\').join('/')}`

// ---------- build-info ----------
let info = {}
try {
  info = JSON.parse(readFileSync(join(dist, 'build-info.json'), 'utf8'))
  if (!info.commit || !info.fecha) error('build-info.json sin commit o fecha')
  if (typeof info.produccion !== 'boolean') error('build-info.json sin produccion')
  if (typeof info.muestras !== 'number') error('build-info.json sin muestras')
} catch (e) {
  error(`build-info.json: ${e.message}`)
}

// ---------- Slugs ----------
const socios = JSON.parse(readFileSync(join(dist, 'slugs.json'), 'utf8'))
const slugs = socios.map((s) => s.slug)
const repetidos = slugs.filter((s, i) => slugs.indexOf(s) !== i)
if (repetidos.length > 0) error(`Slugs repetidos: ${[...new Set(repetidos)].join(', ')}`)
const config = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8')
const fuenteReservados = readFileSync(new URL('../src/data/slugs-reservados.ts', import.meta.url), 'utf8')
const reservados = [
  ...(fuenteReservados.match(/SLUGS_RESERVADOS = \[([\s\S]*?)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)
].map((m) => m[1])
if (reservados.length === 0) error('No se pudo leer SLUGS_RESERVADOS de src/data/slugs-reservados.ts')
for (const s of slugs) if (reservados.includes(s)) error(`El slug "${s}" está reservado`)
for (const s of slugs) if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) error(`Slug inválido: "${s}"`)

// ---------- Redirecciones ----------
const redirects = existsSync(join(dist, '_redirects'))
  ? readFileSync(join(dist, '_redirects'), 'utf8')
      .split('\n')
      .filter((l) => l.trim() && !l.startsWith('#'))
      .map((l) => l.trim().split(/\s+/))
  : []
const origenesRedirigidos = new Set(redirects.map(([de]) => de))

function existe(ruta) {
  const limpia = decodeURI(ruta.split(/[?#]/)[0]).replace(/\/+$/, '') || '/'
  if (origenesRedirigidos.has(limpia)) return true
  const base = join(dist, limpia)
  return (
    (existsSync(base) && statSync(base).isFile()) || existsSync(join(base, 'index.html')) || existsSync(`${base}.html`)
  )
}

for (const [de, a] of redirects) {
  if (de.includes('*')) continue
  if (!existe(a)) error(`_redirects: ${de} apunta a ${a}, que no existe`)
}

// ---------- Páginas ----------
const visibleVacio = [
  [/>\s*—\s*</, 'un "—" solo'],
  [/\bSin datos\b/i, '"Sin datos"'],
  [/\bundefined\b/, '"undefined"'],
  [/>\s*null\s*</, '"null"'],
  [/\bNaN\b/, '"NaN"'],
  [/<(p|dd|dt|h1|h2|h3|li|span|strong)\b[^>]*>\s*<\/\1>/, 'un elemento vacío'],
  [/href="(?:|#|undefined|null)"/, 'un link vacío'],
  [/(?:wa\.me\/|tel:|mailto:)(?:"|undefined|null|\?)/, 'un link de contacto sin número o correo'],
  [/<a\b[^>]*>\s*<\/a>/, 'un link sin texto']
]
// Sitio sin emojis (D-057): en ninguna página, ni en las de muestra. © ® ™ no cuentan.
const emoji = /(?!\u00A9|\u00AE|\u2122)\p{Extended_Pictographic}/u

// Los avisos (role="status", aria-live) arrancan vacíos a propósito: se llenan con JS.
function sinScripts(t) {
  return t
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<template\b[\s\S]*?<\/template>/gi, '')
    .replace(/<(\w+)\b[^>]*(?:role="status"|aria-live=)[^>]*>\s*<\/\1>/g, '')
}

function jsonLd(t, ruta) {
  return [...t.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    try {
      return [JSON.parse(m[1])]
    } catch (e) {
      error(`${ruta}: JSON-LD inválido (${e.message})`)
      return []
    }
  })
}

const sitemap = existsSync(join(dist, 'sitemap.xml')) ? readFileSync(join(dist, 'sitemap.xml'), 'utf8') : ''
let fichas = 0
let muestras = 0
const slugsMuestra = new Set()
for (const archivo of paginas) {
  const ruta = rel(archivo)
  const t = readFileSync(archivo, 'utf8')
  const visible = sinScripts(t)
  const slug = ruta.match(/^\/([^/]+)\/index\.html$/)?.[1]
  // En todas las páginas, no solo en las fichas.
  const conEmoji = visible.match(emoji)
  if (conEmoji) error(`${ruta}: un emoji → ${conEmoji[0]}`)
  for (const id of seccionesVacias(visible)) error(`${ruta}: la sección "${id}" tiene el título y nada más`)

  // Fichas de muestra: pymes inventadas que nunca se publican ni se indexan.
  const muestra = /<[^>]+\sdata-muestra(?=[\s=>])/.test(visible)
  if (muestra) {
    if (info.produccion) error(`${ruta}: ficha de muestra en un build de producción`)
    if (!t.includes('<meta name="robots" content="noindex"')) error(`${ruta}: ficha de muestra sin noindex`)
    if (slug && slugs.includes(slug)) error(`${ruta}: ficha de muestra en slugs.json`)
    if (slug && new RegExp(`/${slug}</loc>`).test(sitemap)) error(`${ruta}: ficha de muestra en el sitemap`)
  }

  // Notas del blog en borrador: se ven en local para revisarlas, nunca se publican ni se indexan.
  if (/<[^>]+\sdata-borrador(?=[\s=>])/.test(visible)) {
    const camino = ruta.replace(/\/index\.html$/, '').replace(/\.html$/, '')
    const escapado = camino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (info.produccion) error(`${ruta}: nota en borrador en un build de producción`)
    if (!t.includes('<meta name="robots" content="noindex"')) error(`${ruta}: nota en borrador sin noindex`)
    if (new RegExp(`${escapado}/?</loc>`).test(sitemap)) error(`${ruta}: nota en borrador en el sitemap`)
    const llms = existsSync(join(dist, 'llms.txt')) ? readFileSync(join(dist, 'llms.txt'), 'utf8') : ''
    if (new RegExp(`${escapado}(?![\\w/-])`).test(llms)) error(`${ruta}: nota en borrador en llms.txt`)
  }

  // La tarjeta de un borrador en /blog: se ve en local, nunca en producción.
  if (info.produccion && /<[^>]+\sdata-tarjeta-borrador(?=[\s=>])/.test(visible)) {
    error(`${ruta}: tarjeta de una nota en borrador en un build de producción`)
  }

  // Links internos (href y src), sin los externos ni los protocolos.
  for (const m of t.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
    if (!existe(m[1])) error(`${ruta}: link roto → ${m[1]}`)
  }

  const canonicas = t.match(/<link rel="canonical"/g) ?? []
  if (!ruta.endsWith('/cartel/index.html') && ruta !== '/404.html' && canonicas.length !== 1) {
    error(`${ruta}: tiene ${canonicas.length} canonical (tiene que ser 1)`)
  }

  const og = t.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
  if (og) {
    const camino = new URL(og).pathname
    if (!existe(camino)) error(`${ruta}: og:image no existe → ${camino}`)
  }

  if (slug && (slugs.includes(slug) || muestra)) {
    if (muestra) {
      muestras++
      slugsMuestra.add(slug)
    } else fichas++
    for (const [re, que] of visibleVacio) {
      const m = visible.match(re)
      if (m) error(`${ruta}: ${que} → ${m[0].slice(0, 80)}`)
    }
    const negocio = jsonLd(t, ruta).find((d) => d['@type'] === 'LocalBusiness')
    if (!negocio) error(`${ruta}: falta el JSON-LD LocalBusiness`)
    else for (const campo of ['name', 'url', 'image']) if (!negocio[campo]) error(`${ruta}: LocalBusiness sin ${campo}`)
    if (!og) error(`${ruta}: falta og:image`)
    for (const privado of ['RUC', 'Notas:', 'Fuente:']) {
      if (visible.includes(privado)) error(`${ruta}: aparece "${privado}", que nunca se muestra`)
    }
  } else {
    jsonLd(t, ruta)
  }
}

if (fichas !== slugs.length) error(`Hay ${slugs.length} socios y ${fichas} fichas`)
// En producción no se mira solo el marcador data-muestra: nada llamado `muestra`
// ni `muestra-…` en la raíz de dist/ (páginas muestra-* ni las imágenes de
// public/muestra/). Un socio real "Muestrario X" (muestrario-x) no frena el build.
if (info.produccion) {
  if (info.muestras !== 0) error(`build-info.json: build de producción con ${info.muestras} fichas de muestra`)
  for (const nombre of readdirSync(dist)) {
    if (nombre === 'muestra' || nombre.startsWith('muestra-'))
      error(`/${nombre}: contenido de muestra en un build de producción`)
  }
}
// En producción, ninguna imagen del blog en dist/_astro sin que la use alguna página:
// sería la de un borrador, que se subiría con el nombre que le puso quien escribió la nota.
// Astro la copia como <nombre>.<hash>.<ext> y sus versiones como <nombre>.<hash>_<otro>.<ext>.
if (info.produccion) {
  const carpetaImagenes = process.env.IMAGENES_BLOG_DIR
    ? resolve(process.env.IMAGENES_BLOG_DIR)
    : fileURLToPath(new URL('../src/content/blog/imagenes/', import.meta.url))
  const nombres = existsSync(carpetaImagenes) ? readdirSync(carpetaImagenes).map((f) => f.replace(/\.[^.]+$/, '')) : []
  const astro = join(dist, '_astro')
  const delBlog = existsSync(astro) ? readdirSync(astro).filter((f) => nombres.some((n) => f.startsWith(`${n}.`))) : []
  if (delBlog.length > 0) {
    const textos = archivos(dist, ['.html', '.xml', '.json', '.txt', '.css', '.webmanifest']).map((f) =>
      readFileSync(f, 'utf8')
    )
    for (const f of delBlog) {
      if (!textos.some((t) => t.includes(`/_astro/${f}`)))
        error(`/_astro/${f}: imagen del blog que ninguna página usa en un build de producción (¿de un borrador?)`)
    }
  }
}
if (typeof info.muestras === 'number' && muestras !== info.muestras) {
  error(`build-info.json dice ${info.muestras} fichas de muestra y hay ${muestras}`)
}

// ---------- datos abiertos (fichas.json, .md por ficha, llms*.txt, ciudades) ----------
const MINIMO_CIUDAD = 3
let origenSitio = null
if (!existe('/datos/fichas.json')) error('Falta /datos/fichas.json')
else {
  let datos = null
  try {
    datos = JSON.parse(readFileSync(join(dist, 'datos/fichas.json'), 'utf8'))
  } catch (e) {
    error(`datos/fichas.json: ${e.message}`)
  }
  if (datos) {
    try {
      origenSitio = new URL(datos.url).origin
    } catch {
      error('datos/fichas.json: url inválida')
    }
    const lista = Array.isArray(datos.fichas) ? datos.fichas : []
    if (datos.cantidad !== lista.length || lista.length !== slugs.length) {
      error(
        `datos/fichas.json: cantidad=${datos.cantidad}, fichas=${lista.length}, slugs.json=${slugs.length} (tienen que coincidir)`
      )
    }
    const enDatos = new Set(lista.map((f) => f.slug))
    for (const s of slugs) if (!enDatos.has(s)) error(`datos/fichas.json: falta el socio "${s}"`)
    for (const s of enDatos) if (!slugs.includes(s)) error(`datos/fichas.json: "${s}" no está en slugs.json`)
    for (const f of lista) {
      if (slugsMuestra.has(f.slug)) error(`datos/fichas.json: ficha de muestra "${f.slug}"`)
    }
    const vacios = (v, camino) => {
      if (v === null || v === '') error(`datos/fichas.json: valor vacío en ${camino}`)
      else if (Array.isArray(v)) {
        for (const [i, x] of v.entries()) vacios(x, `${camino}[${i}]`)
      } else if (typeof v === 'object') for (const [k, x] of Object.entries(v)) vacios(x, `${camino}.${k}`)
    }
    vacios(datos, 'fichas.json')
  }
}

const mdEnDist = readdirSync(dist)
  .filter((n) => n.endsWith('.md'))
  .map((n) => n.slice(0, -3))
const setMd = new Set(mdEnDist)
for (const s of slugs) if (!setMd.has(s)) error(`Falta /${s}.md`)
for (const s of mdEnDist) {
  if (!slugs.includes(s)) error(`/${s}.md no corresponde a ningún socio de slugs.json`)
  if (slugsMuestra.has(s)) error(`/${s}.md es de una ficha de muestra`)
}

const siteUrl = origenSitio ?? (config.match(/'(https:\/\/[^']+)'/)?.[1] ?? '').replace(/\/+$/, '')
if (!siteUrl) error('No se pudo determinar la URL del sitio: no se puede revisar los links de llms*.txt')
for (const nombre of ['llms.txt', 'llms-full.txt']) {
  if (!existe(`/${nombre}`)) {
    error(`Falta /${nombre}`)
    continue
  }
  const t = readFileSync(join(dist, nombre), 'utf8')
  const vistos = new Set()
  for (const m of t.matchAll(/https?:\/\/[^\s)<>\]"']+/g)) {
    const url = m[0].replace(/[.,;:]+$/, '')
    if (!siteUrl || !url.startsWith(siteUrl) || vistos.has(url)) continue
    vistos.add(url)
    const camino = url.slice(siteUrl.length) || '/'
    if (!existe(camino)) error(`${nombre}: el link ${url} no existe en dist/`)
  }
}

let paginasCiudad = 0
for (const archivo of paginas) {
  const ruta = rel(archivo)
  if (!/^\/ciudad\/[^/]+\/(?:[^/]+\/)?index\.html$/.test(ruta)) continue
  if (/^\/ciudad\/[^/]+\/index\.html$/.test(ruta)) paginasCiudad++
  const tarjetas = (readFileSync(archivo, 'utf8').match(/<article\b[^>]*\bdata-tarjeta-socio\b/g) ?? []).length
  if (tarjetas < MINIMO_CIUDAD) error(`${ruta}: lista ${tarjetas} tarjetas (mínimo ${MINIMO_CIUDAD})`)
}

// /ciudad y sus páginas existen solo si hay ciudades: dist y sitemap tienen que coincidir.
const indiceCiudad = existsSync(join(dist, 'ciudad', 'index.html'))
if (indiceCiudad && paginasCiudad === 0) error('/ciudad existe pero no hay ninguna página /ciudad/<c>/')
if (!indiceCiudad && paginasCiudad > 0) error('Hay páginas /ciudad/<c>/ pero falta /ciudad')

const urlsCiudadSitemap = new Set()
for (const m of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const camino = new URL(m[1]).pathname.replace(/\/+$/, '')
  if (camino !== '/ciudad' && !camino.startsWith('/ciudad/')) continue
  urlsCiudadSitemap.add(camino)
  if (!existe(camino)) error(`sitemap.xml: ${camino} no existe en dist/`)
}
for (const archivo of paginas) {
  const ruta = rel(archivo)
  if (!/^\/ciudad(?:\/|\/index\.html$)/.test(ruta)) continue
  const camino = ruta.replace(/\/index\.html$/, '') || '/'
  if (!urlsCiudadSitemap.has(camino)) error(`${ruta}: página de ciudad fuera del sitemap`)
}

// ---------- formulario (/sumate/cargar) ----------
// La página del formulario: sin indexar, un paso por sección y cada campo con su error.
const formulario = join(dist, 'sumate', 'cargar', 'index.html')
if (!existsSync(formulario)) error('Falta /sumate/cargar')
else {
  const t = readFileSync(formulario, 'utf8')
  if (!t.includes('<meta name="robots" content="noindex"')) error('/sumate/cargar: sin noindex')
  for (const p of ['0', '1', '2', '3', '4', '5', '6', 'fin']) {
    if ((t.match(new RegExp(`data-paso="${p}"`, 'g')) ?? []).length !== 1)
      error(`/sumate/cargar: falta el paso ${p} o está repetido`)
  }
  const ids = new Set([...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  for (const [, campo] of t.matchAll(/data-campo="([^"]+)"/g)) {
    if (!t.includes(`data-error="${campo}"`)) error(`/sumate/cargar: el campo "${campo}" no tiene data-error`)
    if (!ids.has(`error-${campo}`)) error(`/sumate/cargar: el campo "${campo}" no tiene id="error-${campo}"`)
  }
  for (const [, para] of t.matchAll(/<label\b[^>]*\sfor="([^"]+)"/g)) {
    if (!ids.has(para)) error(`/sumate/cargar: <label for="${para}"> no apunta a nada`)
  }
  for (const [, lista] of t.matchAll(/aria-describedby="([^"]+)"/g)) {
    for (const id of lista.split(/\s+/))
      if (!ids.has(id)) error(`/sumate/cargar: aria-describedby apunta a "${id}", que no existe`)
  }
  // El HTML no trae los campos privados: los dibuja la isla (además del control general de abajo).
  // /pedir-cambio usa a propósito ids y names con prefijo ("pedido-contacto"): el contacto lo pone
  // la persona y nunca está en dist/; el control general de abajo no se afloja por eso.
  for (const clave of camposPrivadosForm()) {
    if (t.includes(`data-campo="${clave}"`) || t.includes(`id="i-${clave}"`))
      error(`/sumate/cargar: el campo privado "${clave}" viene en el HTML`)
  }
  // Turnstile se carga recién al tocar "Enviar"; el bloque de tus datos lo dibuja la isla.
  if (t.includes('challenges.cloudflare.com')) error('/sumate/cargar: Turnstile viene en el HTML; se carga al enviar')
  if (t.includes('Esto no se publica')) error('/sumate/cargar: el bloque de datos privados viene en el HTML')
}
// ---------- panel /admin ----------
// Es una cáscara: la cola, las fichas y los privados llegan por /api/admin/* con Access.
const panel = join(dist, 'admin', 'index.html')
if (!existsSync(panel)) error('Falta /admin')
else {
  const t = readFileSync(panel, 'utf8')
  if (!t.includes('<meta name="robots" content="noindex"')) error('/admin: sin noindex')
  if (t.includes('data-abrir=')) error('/admin: trae filas de la cola en el HTML')
  for (const clave of ['"datos"', '"privado"', '"chequeos"', 'wa.me/'])
    if (t.includes(clave)) error(`/admin: trae datos de fichas en el HTML (${clave})`)
  // Los slugs de slugs.json, ya leídos arriba: si la lista viniera vacía este control no controlaría nada.
  if (slugs.length === 0) error('/admin: no hay slugs para controlar los links')
  for (const slug of slugs) if (t.includes(`/${slug}"`)) error(`/admin: trae un link a la ficha ${slug}`)
  if (t.includes('cloudflareinsights')) error('/admin: carga el beacon de analítica (muestra datos privados)')
  const mapa = readFileSync(join(dist, 'sitemap.xml'), 'utf8')
  if (mapa.includes('/admin')) error('/admin aparece en el sitemap')
  if (!readFileSync(join(dist, 'robots.txt'), 'utf8').includes('Disallow: /admin')) error('robots.txt no cierra /admin')
}
function camposPrivadosForm() {
  return JSON.parse(readFileSync(new URL('../src/lib/ficha/campos-privados.json', import.meta.url), 'utf8'))
}

// ---------- datos privados ----------
// Las del alta y las de los pedidos de cambio o baja (el contacto de quien pide).
const camposPrivados = [
  ...JSON.parse(readFileSync(new URL('../src/lib/ficha/campos-privados.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('../src/lib/pedidos/campos-privados.json', import.meta.url), 'utf8'))
]
// Claves que puede traer una ficha en dist/datos/fichas.json: las de FichaPublica
// (src/lib/datos-abiertos/ficha-publica.ts) más las de sus objetos anidados
// (precios: que/desde_gs; redes: nombre/url). Si FichaPublica crece, sumá la clave acá.
const CLAVES_FICHA_PUBLICA = new Set([
  'nombre',
  'slug',
  'url',
  'rubro',
  'rubros_secundarios',
  'ciudad',
  'barrio',
  'frase',
  'descripcion',
  'productos',
  'mas_pedido',
  'precios',
  'que',
  'desde_gs',
  'horarios',
  'cobertura',
  'pagos',
  'vende_a',
  'factura',
  'desde',
  'socia_asomipymes',
  'verificada',
  'whatsapp',
  'telefono',
  'web',
  'redes'
])
// Etiquetas en negrita (**Etiqueta:**) que emiten fichaEnMarkdown y llms.ts: hoy ninguna
// (las filas son "- Etiqueta: valor"). Todo "**X:**" es dato de más y se rechaza.
const ETIQUETAS_NEGRITA = new Set([])

for (const ruta of archivos(dist, ['.html', '.json', '.xml', '.vcf', '.txt', '.md'])) {
  const t = readFileSync(ruta, 'utf8')
  const esTexto = ruta.endsWith('.md') || ruta.endsWith('.txt')
  if (esTexto) {
    for (const m of t.matchAll(/\*\*([^*\n]{1,40}):\*\*/g)) {
      if (!ETIQUETAS_NEGRITA.has(m[1])) error(`${rel(ruta)}: etiqueta en negrita fuera de la lista blanca "${m[1]}"`)
    }
  }
  for (const clave of camposPrivados) {
    if (t.includes(`"${clave}"`) || t.includes(`data-${clave}=`) || t.includes(`name="${clave}"`)) {
      error(`${rel(ruta)}: aparece el dato privado "${clave}"`)
    }
  }
}

// Lista blanca de claves de cada ficha en datos/fichas.json (anidadas incluidas).
{
  const datos = JSON.parse(readFileSync(join(dist, 'datos', 'fichas.json'), 'utf8'))
  const revisar = (o, ficha) => {
    if (Array.isArray(o)) {
      for (const x of o) revisar(x, ficha)
      return
    }
    if (o === null || typeof o !== 'object') return
    for (const [k, v] of Object.entries(o)) {
      if (!CLAVES_FICHA_PUBLICA.has(k))
        error(`datos/fichas.json: clave fuera de la lista blanca "${k}" (ficha ${ficha})`)
      revisar(v, ficha)
    }
  }
  for (const f of datos.fichas ?? []) revisar(f, f?.slug ?? '?')
}

// Nombre viejo: el sitio se llama Entre Pymes (D-058). No se buscan elegipyme-web.pages.dev ni elegipyme:borrador.
{
  const VIEJOS = ['Elegí Pyme', 'Elegi Pyme', 'elegipyme.org']
  for (const ruta of archivos(dist, ['.html', '.json', '.txt', '.xml', '.md', '.vcf'])) {
    const t = readFileSync(ruta, 'utf8')
    for (const v of VIEJOS) if (t.includes(v)) error(`Nombre viejo "${v}" en ${rel(ruta)}`)
  }
}

if (errores.length > 0) {
  console.error(`validate:build encontró ${errores.length} problema(s):\n${errores.slice(0, 100).join('\n')}`)
  if (errores.length > 100) console.error(`… y ${errores.length - 100} más.`)
  process.exit(1)
}
console.log(
  `validate:build OK: ${paginas.length} páginas, ${fichas} fichas, ${muestras} de muestra, ${redirects.length} redirecciones.`
)
