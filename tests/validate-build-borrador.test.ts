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
}

/** Arma un dist/ mínimo con una nota en /blog/prueba y corre el validador sobre esa carpeta. */
function validar({ html = nota(), produccion = false, sitemap = '', llms = '' }: Opciones = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dist-borrador-'))
  carpetas.push(dir)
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
  const r = spawnSync(process.execPath, [script], { env: { ...process.env, DIST_DIR: dir }, encoding: 'utf8' })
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
      sitemap: `<url><loc>${sitio}/blog/prueba-publicada</loc></url>`,
      llms: `- [Otra](${sitio}/blog/prueba-publicada)`
    })
    // Otras reglas piden más archivos; acá solo importa que no acuse el borrador.
    expect(r.salida).not.toContain('nota en borrador')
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
