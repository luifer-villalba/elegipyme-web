import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import ejemplo from '../src/data/fichas-ejemplo.json'
import muestra from '../src/data/fichas-muestra.json'
import { fichaGuardadaSchema, fichaSchema, solicitudSchema } from '../src/lib/ficha/esquema'
import * as colores from '../src/styles/colores'

const MSG_IMAGEN = 'Subí la imagen de nuevo.'
const fichas = muestra as unknown[]
const DIR = join(__dirname, '..', 'public', 'muestra')

/** Todas las rutas /muestra/... que aparecen en el JSON, a cualquier profundidad. */
function rutas(v: unknown): string[] {
  if (typeof v === 'string') return v.startsWith('/muestra/') ? [v] : []
  if (Array.isArray(v)) return v.flatMap(rutas)
  if (v && typeof v === 'object') return Object.values(v).flatMap(rutas)
  return []
}

describe('fichas de muestra', () => {
  it('son cuatro y cada una pasa fichaGuardadaSchema', () => {
    expect(fichas).toHaveLength(4)
    for (const f of fichas) {
      const r = fichaGuardadaSchema.safeParse(f)
      expect(r.success, JSON.stringify(r.error?.issues)).toBe(true)
    }
  })

  it('como solicitud, solo falla pidiendo subir de nuevo las imágenes', () => {
    for (const f of fichas) {
      const datos = (f as { datos: unknown }).datos
      const r = solicitudSchema.safeParse(datos)
      const mensajes = r.success ? [] : r.error.issues.map((i) => i.message)
      expect(mensajes.length).toBeGreaterThan(0)
      for (const m of mensajes) expect(m).toBe(MSG_IMAGEN)
    }
  })

  it('los slugs empiezan con muestra- y no chocan con los de ejemplo', () => {
    const usados = new Set((ejemplo as { slug: string }[]).map((f) => f.slug))
    for (const f of fichas as { slug: string }[]) {
      expect(f.slug.startsWith('muestra-')).toBe(true)
      expect(usados.has(f.slug)).toBe(false)
    }
    expect(new Set((fichas as { slug: string }[]).map((f) => f.slug)).size).toBe(4)
  })

  it('cada imagen /muestra/ que se cita existe en public/muestra/', () => {
    const todas = fichas.flatMap(rutas)
    expect(todas.length).toBeGreaterThan(0)
    for (const ruta of todas) expect(existsSync(join(DIR, ruta.replace('/muestra/', ''))), ruta).toBe(true)
  })

  it('no hay SVG sueltos sin usar en public/muestra/', () => {
    const citadas = new Set(fichas.flatMap(rutas).map((r) => r.replace('/muestra/', '')))
    for (const a of readdirSync(DIR)) expect(citadas.has(a), a).toBe(true)
  })
  it('Doña Rosa llena todos los bloques de la ficha', () => {
    const rosa = (fichas as { slug: string; datos: Record<string, unknown> }[]).find(
      (f) => f.slug === 'muestra-panificados-dona-rosa'
    )
    expect(rosa).toBeDefined()
    for (const clave of Object.keys(fichaSchema.shape)) expect(rosa?.datos[clave], clave).toBeDefined()
  })

  it('cada una tiene su WhatsApp de mentira, de 0981 000 001 a 0981 000 004', () => {
    const numeros = (fichas as { datos: { whatsapp?: { mostrar: string } } }[]).map((f) => f.datos.whatsapp?.mostrar)
    expect(numeros.sort()).toEqual(['0981 000 001', '0981 000 002', '0981 000 003', '0981 000 004'])
  })

  it('no todas son socias ni todas verificadas', () => {
    const f = fichas as { socia: boolean; verificada: boolean }[]
    expect(new Set(f.map((x) => x.socia)).size).toBe(2)
    expect(new Set(f.map((x) => x.verificada)).size).toBe(2)
  })

  it('los SVG son planos, chicos, con viewBox y medidas, y solo con colores de colores.ts', () => {
    const permitidos = new Set(Object.values(colores).map((c) => String(c).toUpperCase()))
    const svgs = readdirSync(DIR).filter((a) => a.endsWith('.svg'))
    expect(svgs.length).toBeGreaterThan(0)
    for (const a of svgs) {
      const ruta = join(DIR, a)
      const texto = readFileSync(ruta, 'utf8')
      expect(statSync(ruta).size, a).toBeLessThan(3072)
      expect(texto, a).toMatch(/<svg[^>]*\sviewBox="[^"]+"/)
      expect(texto, a).toMatch(/<svg[^>]*\swidth="\d+"/)
      expect(texto, a).toMatch(/<svg[^>]*\sheight="\d+"/)
      expect(texto, a).not.toMatch(/gradient|<image|<script|\bon\w+=/i)
      expect(texto, a).not.toMatch(/\p{Extended_Pictographic}/u)
      expect(texto, a).not.toMatch(/\b(?:rgb|hsl)a?\(/)
      for (const [hex] of texto.matchAll(/#[0-9a-fA-F]{3,8}\b/g))
        expect(permitidos.has(hex.toUpperCase()), `${a}: ${hex}`).toBe(true)
    }
  })
})
