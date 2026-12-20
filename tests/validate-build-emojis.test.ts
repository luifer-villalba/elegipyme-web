import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

/*
 * Sitio sin emojis (D-057): validate:build frena si un emoji sale en el texto
 * de cualquier página, no solo en las fichas. © ® ™ no cuentan. El dist/ de
 * prueba no está completo (le faltan /admin, llms-full.txt…), así que se mira
 * solo el aviso del emoji, no el código de salida.
 */

const script = new URL('../scripts/validate-build.mjs', import.meta.url).pathname
const carpetas: string[] = []

/** Arma un dist/ mínimo con una página en /hola y corre el validador. */
function validar(cuerpo: string, { muestra = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dist-emojis-'))
  const carpetaImagenes = mkdtempSync(join(tmpdir(), 'imagenes-blog-'))
  carpetas.push(dir, carpetaImagenes)
  const cabeza = muestra ? '<meta name="robots" content="noindex">' : ''
  const marca = muestra ? ' data-muestra' : ''
  mkdirSync(join(dir, 'hola'), { recursive: true })
  writeFileSync(join(dir, 'hola', 'index.html'), `<html><head>${cabeza}</head><body${marca}>${cuerpo}</body></html>`)
  mkdirSync(join(dir, 'datos'), { recursive: true })
  writeFileSync(join(dir, 'datos', 'fichas.json'), JSON.stringify({ fichas: [] }))
  writeFileSync(join(dir, 'slugs.json'), '[]')
  writeFileSync(join(dir, 'sitemap.xml'), '<urlset></urlset>')
  writeFileSync(join(dir, 'robots.txt'), 'Disallow: /admin')
  writeFileSync(join(dir, 'llms.txt'), '')
  writeFileSync(
    join(dir, 'build-info.json'),
    JSON.stringify({ commit: 'abc', fecha: '2026-12-20', produccion: false, muestras: 0 })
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

describe('validate:build y los emojis', () => {
  it('frena si una página cualquiera tiene un emoji, y nombra la página y el carácter', () => {
    const r = validar('<p>Hola 🛵</p>')
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('/hola/index.html')
    expect(r.salida).toContain('🛵')
  })

  it('pasa la misma página sin el emoji', () => {
    expect(validar('<p>Hola</p>').salida).not.toContain('emoji')
  })

  it('© ® ™ no cuentan', () => {
    expect(validar('<p>Hola © ® ™</p>').salida).not.toContain('emoji')
  })

  it('un emoji dentro de un script no cuenta', () => {
    expect(validar('<p>Hola</p><script>const x = "🛵"</script>').salida).not.toContain('emoji')
  })

  it('las páginas de muestra no tienen excepción', () => {
    const r = validar('<p>Hola 🌙</p>', { muestra: true })
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain('🌙')
  })
})
