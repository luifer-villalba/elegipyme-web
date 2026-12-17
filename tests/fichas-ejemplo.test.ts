import { describe, expect, it } from 'vitest'
import { SLUGS_RESERVADOS } from '../src/config'
import fichasJson from '../src/data/fichas-ejemplo.json'
import { CAMPOS_PRIVADOS, type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista, socioSchema } from '../src/lib/ficha/vista'

const fichas = fichasJson as FichaGuardada[]

/** Todas las claves de un valor, a cualquier profundidad. */
function claves(v: unknown): string[] {
  if (Array.isArray(v)) return v.flatMap(claves)
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => [k, ...claves(x)])
  return []
}

function conDesde(desde: number | undefined): FichaGuardada {
  return {
    id: 'x',
    slug: 'x',
    socia: false,
    verificada: false,
    nivel: null,
    datos: { nombre: 'X', rubro: 'alimentos', ...(desde ? { desde } : {}) }
  }
}

describe('fichas de ejemplo', () => {
  it('son 200 y todas pasan el esquema', () => {
    expect(fichas).toHaveLength(200)
    for (const f of fichas) expect(fichaGuardadaSchema.safeParse(f).success, f.slug).toBe(true)
  })

  it('los slugs son únicos y ninguno está reservado', () => {
    const slugs = fichas.map((f) => f.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const r of SLUGS_RESERVADOS) expect(slugs).not.toContain(r)
  })

  it('ninguna trae un dato privado', () => {
    const todas = new Set(claves(fichas))
    for (const c of CAMPOS_PRIVADOS) expect(todas.has(c), c).toBe(false)
  })
})

describe('aVista', () => {
  it('calcula los años desde el año de inicio', () => {
    expect(aVista(conDesde(2011), 2026).anios).toBe(15)
    expect(aVista(conDesde(undefined), 2026).anios).toBeUndefined()
    expect(aVista(conDesde(2026), 2026).anios).toBeUndefined()
  })

  it('nunca devuelve un texto vacío ni un guion de relleno', () => {
    for (const f of fichas) {
      const textos = Object.values(aVista(f, 2026)).filter((v) => typeof v === 'string')
      for (const t of textos) {
        expect(t.trim(), f.slug).not.toBe('')
        expect(t, f.slug).not.toBe('—')
      }
    }
  })
})

describe('aVista: marcas', () => {
  const base: FichaGuardada = {
    id: 'x',
    slug: 'x',
    socia: false,
    verificada: false,
    nivel: null,
    datos: { nombre: 'X', rubro: 'alimentos', descripcion: 'Una descripción bastante larga para pasar los cuarenta.' }
  }

  it('lleva la marca de socia tal como está guardada', () => {
    expect(aVista(base, 2026).socia).toBe(false)
    expect(aVista({ ...base, socia: true }, 2026).socia).toBe(true)
  })

  it('con solo un teléfono fijo no cuenta como ficha completa', () => {
    const fijo = { whatsapp: undefined, llamar: '+59521234567', mostrar: '021 234 567' }
    expect(aVista({ ...base, datos: { ...base.datos, whatsapp: fijo } }, 2026).fichaCompleta).toBe(false)
  })
})

describe('aVista: ficha entera, verificada y muestra', () => {
  it('lleva la ficha tal cual y copia verificada', () => {
    for (const f of fichas) {
      const v = aVista(f, 2026)
      expect(v.ficha).toEqual(f.datos)
      expect(v.verificada).toBe(f.verificada)
    }
  })

  it('muestra es false por defecto y true si se pide', () => {
    expect(aVista(fichas[0], 2026).muestra).toBe(false)
    expect(aVista(fichas[0], 2026, { muestra: true }).muestra).toBe(true)
  })

  it('la vista de las 200 fichas pasa socioSchema', () => {
    for (const f of fichas) {
      expect(() => socioSchema.parse(aVista(f, 2026))).not.toThrow()
    }
  })
})
