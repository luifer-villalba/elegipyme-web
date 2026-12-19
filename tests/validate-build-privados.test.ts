import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const privados: string[] = JSON.parse(
  readFileSync(new URL('../src/lib/ficha/campos-privados.json', import.meta.url), 'utf8')
)
const script = new URL('../scripts/validate-build.mjs', import.meta.url).pathname
const carpetas: string[] = []

/** Arma un dist/ mínimo con una sola página y corre el validador sobre esa carpeta. */
function validar(html: string) {
  const dir = mkdtempSync(join(tmpdir(), 'dist-privados-'))
  carpetas.push(dir)
  mkdirSync(join(dir, 'datos'), { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
  writeFileSync(join(dir, 'datos', 'fichas.json'), JSON.stringify({ fichas: [] }))
  // Lo que el validador lee siempre: sin esto se cae antes de llegar a la regla de privados.
  writeFileSync(join(dir, 'slugs.json'), '[]')
  writeFileSync(join(dir, 'sitemap.xml'), '<urlset></urlset>')
  writeFileSync(join(dir, 'robots.txt'), 'Disallow: /admin')
  const r = spawnSync(process.execPath, [script], { env: { ...process.env, DIST_DIR: dir }, encoding: 'utf8' })
  return { codigo: r.status, salida: `${r.stdout}${r.stderr}` }
}

afterEach(() => {
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('validate:build y los datos privados', () => {
  it('frena y nombra la clave cuando una página trae un dato privado', () => {
    const clave = privados[0]
    const r = validar(`<html><body><script type="application/json">{"${clave}":"x"}</script></body></html>`)
    expect(r.codigo).not.toBe(0)
    expect(r.salida).toContain(`aparece el dato privado "${clave}"`)
  })

  it('frena con cualquiera de las claves privadas', () => {
    for (const clave of privados) {
      const r = validar(`<html><body><input name="${clave}"></body></html>`)
      expect(r.codigo, clave).not.toBe(0)
      expect(r.salida, clave).toContain(`aparece el dato privado "${clave}"`)
    }
  })

  it('una página limpia no dispara el error de dato privado', () => {
    const r = validar('<html><body><p>Hola</p></body></html>')
    // Otras reglas piden más archivos; acá solo importa que no acuse datos privados.
    expect(r.salida).not.toContain('aparece el dato privado')
  })
})
