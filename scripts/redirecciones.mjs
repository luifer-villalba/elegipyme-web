// Escribe dist/_redirects (Cloudflare Pages) después del build.
//
// Un QR impreso en un cartel no se puede romper. Por eso:
// 1. Las redirecciones de src/data/redirecciones.json van con 301.
// 2. En producción se bajan los slugs del deploy anterior (/slugs.json). Si
//    alguno desapareció y no tiene redirección, se manda a /buscar?q=<nombre>
//    (302) y se avisa: así el cartel lleva a algo útil, pero alguien tiene que
//    agregar la redirección buena.
//
// No frena el build: un deploy diario frenado deja el sitio sin actualizar.
// La redirección a la búsqueda es la red de seguridad.
import { readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const sitio = (process.env.PUBLIC_SITE_URL || 'https://entrepymes.com.py').replace(/\/+$/, '')
const actuales = JSON.parse(readFileSync(new URL('slugs.json', dist), 'utf8'))
const slugs = new Set(actuales.map((s) => s.slug))
const { redirecciones } = JSON.parse(readFileSync(new URL('../src/data/redirecciones.json', import.meta.url), 'utf8'))

const lineas = []
for (const [viejo, nuevo] of Object.entries(redirecciones)) {
  if (!slugs.has(nuevo)) {
    console.error(`redirecciones.json: "${viejo}" apunta a "${nuevo}", que no existe en este build.`)
    process.exit(1)
  }
  lineas.push(`/${viejo} /${nuevo} 301`, `/${viejo}/* /${nuevo}/:splat 301`)
}

// Solo en el deploy de Cloudflare (o si se pide): en local y en CI no hay deploy anterior que comparar.
if (process.env.CF_PAGES === '1' || process.env.COMPARAR_SLUGS === '1') {
  try {
    const r = await fetch(`${sitio}/slugs.json`, { signal: AbortSignal.timeout(15000) })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const anteriores = await r.json()
    for (const { slug, nombre } of anteriores) {
      if (slugs.has(slug) || slug in redirecciones) continue
      console.warn(
        `AVISO: "${slug}" (${nombre}) estaba publicado y ya no existe. Se redirige a la búsqueda; agregalo a src/data/redirecciones.json.`
      )
      lineas.push(
        `/${slug} /buscar?q=${encodeURIComponent(nombre)} 302`,
        `/${slug}/* /buscar?q=${encodeURIComponent(nombre)} 302`
      )
    }
  } catch (error) {
    console.warn(`AVISO: no se pudieron comparar los slugs con el deploy anterior (${error.message}).`)
  }
}

writeFileSync(new URL('_redirects', dist), lineas.length > 0 ? `${lineas.join('\n')}\n` : '')
console.log(`_redirects: ${lineas.length / 2} redirección(es).`)
