import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'astro/zod'
import { describe, expect, it } from 'vitest'
import { esquemaNota, ID_VALIDO, type Nota, notasPublicadas, notasVisibles, ordenar } from '../src/lib/blog'
import { SLUGS_RESERVADOS } from '../src/data/slugs-reservados'

const PROHIBIDAS =
  /soluciones|calidad|innovaci[oó]n|pasi[oó]n|a tu medida|l[ií]deres|comprometidos|verificado|garantizado|confiable|recomendado|lo más buscado/i

const CARPETA = join(process.cwd(), 'src/content/blog')

/** Un `image()` falso: en el build lo da Astro. */
const esquema = esquemaNota(() => z.object({ src: z.string() }))

function nota(id: string, fecha: string, borrador = false): Nota {
  return { id, data: { titulo: `Nota ${id}`, bajada: 'Una bajada', fecha: new Date(fecha), borrador } }
}

const VALIDA = {
  titulo: 'Cómo encontrar una pyme',
  bajada: 'Buscás lo que necesitás y le escribís directo a la pyme por WhatsApp.',
  fecha: '2026-12-19'
}

describe('orden de las notas', () => {
  it('la más nueva primero y, si empatan, por id', () => {
    const ids = ordenar([nota('b', '2026-12-01'), nota('c', '2026-12-10'), nota('a', '2026-12-01')]).map((n) => n.id)
    expect(ids).toEqual(['c', 'a', 'b'])
  })
})

describe('notas visibles y publicadas', () => {
  const notas = [nota('vieja', '2026-11-01'), nota('borrador', '2026-12-15', true), nota('nueva', '2026-12-10')]

  it('en producción no hay borradores', () => {
    expect(notasVisibles(notas, { produccion: true }).map((n) => n.id)).toEqual(['nueva', 'vieja'])
  })

  it('fuera de producción se ven los borradores', () => {
    expect(notasVisibles(notas, { produccion: false }).map((n) => n.id)).toEqual(['borrador', 'nueva', 'vieja'])
  })

  it('las publicadas nunca traen borradores', () => {
    expect(notasPublicadas(notas).map((n) => n.id)).toEqual(['nueva', 'vieja'])
  })
})

describe('esquema de la nota', () => {
  it('acepta una nota válida y el borrador es false por defecto', () => {
    const r = esquema.safeParse(VALIDA)
    expect(r.success).toBe(true)
    expect(r.data?.borrador).toBe(false)
    expect(r.data?.fecha).toBeInstanceOf(Date)
  })

  it('acepta imagen con imagenAlt', () => {
    expect(esquema.safeParse({ ...VALIDA, imagen: { src: 'a.jpg' }, imagenAlt: 'Una panadería' }).success).toBe(true)
  })

  it('rechaza imagen sin imagenAlt', () => {
    const r = esquema.safeParse({ ...VALIDA, imagen: { src: 'a.jpg' } })
    expect(r.success).toBe(false)
    expect(r.error?.issues.some((i) => i.path.includes('imagenAlt'))).toBe(true)
  })

  it('rechaza un campo de más', () => {
    expect(esquema.safeParse({ ...VALIDA, autor: 'Alguien' }).success).toBe(false)
  })

  it('rechaza un título o una bajada demasiado cortos', () => {
    expect(esquema.safeParse({ ...VALIDA, titulo: 'Corto' }).success).toBe(false)
    expect(esquema.safeParse({ ...VALIDA, bajada: 'Corta' }).success).toBe(false)
  })
})

describe('archivos de src/content/blog', () => {
  const archivos = readdirSync(CARPETA).filter((f) => f.endsWith('.md'))

  it('el nombre de cada archivo es una URL válida', () => {
    expect(archivos.length).toBeGreaterThan(0)
    const malos = archivos.map((f) => f.slice(0, -3)).filter((id) => !ID_VALIDO.test(id))
    expect(malos).toEqual([])
  })

  it('la nota de arranque es borrador hasta que el dueño la apruebe', () => {
    const texto = readFileSync(join(CARPETA, 'como-encontrar-una-pyme.md'), 'utf8')
    const frontmatter = texto.split('---')[1] ?? ''
    expect(frontmatter).toMatch(/^borrador: true$/m)
  })

  it('ninguna nota usa palabras prohibidas', () => {
    for (const f of archivos) expect(readFileSync(join(CARPETA, f), 'utf8')).not.toMatch(PROHIBIDAS)
  })

  it('/blog es un slug reservado', () => {
    expect(SLUGS_RESERVADOS).toContain('blog')
  })
})
