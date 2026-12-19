import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const script = new URL('../scripts/validate-build.mjs', import.meta.url).pathname
const carpetas: string[] = []
const sitio = 'https://ejemplo.com.py'
const noindex = '<meta name="robots" content="noindex">'
const nota = (cabeza = noindex) =>
  `<html><head>${cabeza}</head><body><article aria-labelledby="t" data-borrador><h1 id="t">Nota</h1></article></body></html>`

interface Opciones {
  html?: string
  produccion?: boolean
  sitemap?: string
  llms?: string
  /** Páginas de más: ruta dentro de dist → HTML. */
  extras?: Record<string, string>
  /** Archivos en dist/_astro. */
  astro?: string[]
  /** Archivos en la carpeta de imágenes del blog (IMAGENES_BLOG_DIR). */
  imagenes?: string[]
}

/** Arma un dist/ mínimo con una nota en /blog/prueba y corre el validador sobre esa carpeta. */
function validar({
  html = nota(),
  produccion = false,
  sitemap = '',
  llms = '',
  extras = {},
  astro = [],
  imagenes = []
}: Opciones = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dist-borrador-'))
  const carpetaImagenes = mkdtempSync(join(tmpdir(), 'imagenes-blog-'))
  carpetas.push(dir, carpetaImagenes)
  for (const f of imagenes) writeFileSync(join(carpetaImagenes, f), '')
  for (const [ruta, contenido] of Object.entries(extras)) {
    mkdirSync(join(dir, ruta, '..'), { recursive: true })
    writeFileSync(join(dir, ruta), contenido)
  }
  if (astro.length > 0) mkdirSync(join(dir, '_astro'))
  for (const f of astro) writeFileSync(join(dir, '_astro', f), '')
  mkdirSync(join(dir, 'datos'), { recursive: true })
  mkdirSync(join(dir, 'blog', 'prueba'), { recursive: true })
  writeFileSync(join(dir, 'blog', 'prueba', 'index.html'), html)
  writeFileSync(join(dir, 'datos', 'fichas.json'), JSON.stringify({ fichas: [] }))
  writeFileSync(join(dir, 'slugs.json'), '[]')
  writeFileSync(join(dir, 'sitemap.xml'), `<urlset>${sitemap}</urlset>`)
  writeFileSync(join(dir, 'robots.txt'), 'Disallow: /admin')
  writeFileSync(join(dir, 'llms.txt'), llms)
  writeFileSync(
    join(dir, 'build-info.json'),
    JSON.stringify({ commit: 'abc', fecha: '2026-12-19', produccion, muestras: 0 })
  )
  const r = spawnSync(process.execPath, [script], {
    env: { ...process.env, DIST_DIR: dir, IMAGENES_BLOG_DIR: carpetaImagenes },
    encoding: 'utf8'
  })
  return { codigo: r.status, salida: `${r.stdout}${r.stderr}` }
}

afterEach(() => {
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('validate:build y las notas en borrador', () => {
  it('frena si una nota en borrador sale en un build de producción', () => {
    const r = validar({ produccion: true })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('nota en borrador en un build de producción')
  })

  it('frena si la nota en borrador no tiene noindex', () => {
    const r = validar({ html: nota('') })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('nota en borrador sin noindex')
  })

  it('frena si la nota en borrador está en el sitemap', () => {
    const r = validar({ sitemap: `<url><loc>${sitio}/blog/prueba</loc></url>` })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('nota en borrador en el sitemap')
  })

  it('frena si la nota en borrador está en llms.txt', () => {
    const r = validar({ llms: `- [Nota](${sitio}/blog/prueba): prueba` })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('nota en borrador en llms.txt')
  })

  it('una nota en borrador bien armada en local no dispara ninguno de esos errores', () => {
    const r = validar({
      html: nota(`${noindex}<link rel="canonical" href="${sitio}/blog/prueba">`),
      sitemap: `<url><loc>${sitio}/blog/prueba-publicada</loc></url>`,
      llms: `- [Otra](${sitio}/blog/prueba-publicada)`
    })
    // Otras reglas piden más archivos; acá solo importa que no acuse el borrador
    // ni dé ningún otro error sobre su página.
    expect(r.salida).not.toContain('nota en borrador')
    expect(r.salida).not.toContain('/blog/prueba/index.html')
  })

  it('una nota publicada (sin data-borrador) no dispara la regla', () => {
    const r = validar({
      html: '<html><body><article aria-labelledby="t"><h1 id="t">Nota</h1></article></body></html>',
      produccion: true,
      sitemap: `<url><loc>${sitio}/blog/prueba</loc></url>`
    })
    expect(r.salida).not.toContain('nota en borrador')
  })
})

/** /blog con una tarjeta; `borrador` le pone data-tarjeta-borrador. */
const lista = (borrador: boolean) =>
  `<html><body><a href="/blog/prueba" class="tarjeta"${borrador ? ' data-tarjeta-borrador' : ''}>Nota</a></body></html>`

describe('validate:build y la tarjeta de un borrador en /blog', () => {
  const html = '<html><body><p>Nota publicada</p></body></html>'

  it('frena si la tarjeta de un borrador sale en un build de producción', () => {
    const r = validar({ html, produccion: true, extras: { 'blog/index.html': lista(true) } })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('/blog/index.html: tarjeta de una nota en borrador en un build de producción')
  })

  it('en local la tarjeta del borrador no se acusa', () => {
    const r = validar({ html, extras: { 'blog/index.html': lista(true) } })
    expect(r.salida).not.toContain('tarjeta de una nota en borrador')
  })

  it('una tarjeta publicada no se acusa en producción', () => {
    const r = validar({ html, produccion: true, extras: { 'blog/index.html': lista(false) } })
    expect(r.salida).not.toContain('tarjeta de una nota en borrador')
  })
})

describe('validate:build y las imágenes del blog en producción', () => {
  const html = '<html><body><img src="/_astro/publicada.AbC123_x1.webp" alt="Una"></body></html>'
  const base = { html, imagenes: ['borrador.jpg', 'publicada.jpg'] }

  it('frena si una imagen del blog queda en dist/_astro sin que la use ninguna página', () => {
    const r = validar({ ...base, produccion: true, astro: ['borrador.DOLfcojK.jpg', 'publicada.AbC123_x1.webp'] })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('/_astro/borrador.DOLfcojK.jpg: imagen del blog que ninguna página usa')
    expect(r.salida).not.toContain('/_astro/publicada.AbC123_x1.webp')
  })

  it('no acusa las imágenes que usa alguna página ni las que no son del blog', () => {
    const r = validar({ ...base, produccion: true, astro: ['publicada.AbC123_x1.webp', 'otra.Zz9.jpg'] })
    expect(r.salida).not.toContain('imagen del blog')
  })

  it('fuera de producción no mira las imágenes', () => {
    const r = validar({ ...base, astro: ['borrador.DOLfcojK.jpg'] })
    expect(r.salida).not.toContain('imagen del blog')
  })
})
