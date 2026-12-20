import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'astro/zod'
import { describe, expect, it } from 'vitest'
import { esquemaNota, ID_VALIDO, type Nota, notasPublicadas, notasVisibles, ordenar } from '../src/lib/blog'
import { SLUGS_RESERVADOS } from '../src/data/slugs-reservados'
import { SITE_URL } from '../src/config'
import { jsonLdBlog, jsonLdNota } from '../src/lib/schema'

// Las de CLAUDE.md más "confiable" y "recomendado". Con límites de palabra (letras con tilde
// incluidas, por eso la bandera u): "calidad" no agarra "localidad".
const PROHIBIDAS =
  /(?<!\p{L})(?:soluciones|calidad|innovaci[oó]n|pasi[oó]n|a tu medida|l[ií]deres|comprometidos|verificado|garantizado|confiable|recomendado|lo más buscado)(?!\p{L})/iu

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

  it('la fecha solo AAAA-MM-DD: con hora y zona, o un día que no existe, no pasa', () => {
    expect(esquema.safeParse(VALIDA).data?.fecha.toISOString()).toBe('2026-12-19T00:00:00.000Z')
    // Lo que da el YAML con `fecha: 2026-12-19`.
    expect(esquema.safeParse({ ...VALIDA, fecha: new Date('2026-12-19') }).success).toBe(true)
    // `fecha: 2026-12-19T22:00:00-03:00` en el YAML: en UTC ya es el 20.
    expect(esquema.safeParse({ ...VALIDA, fecha: new Date('2026-12-19T22:00:00-03:00') }).success).toBe(false)
    for (const fecha of ['2026-12-19T22:00:00-03:00', '19/12/2026', '2026-2-1', '2026-02-30', 'mañana']) {
      expect(esquema.safeParse({ ...VALIDA, fecha }).success, fecha).toBe(false)
    }
    expect(esquema.safeParse({ ...VALIDA, fecha: new Date(Number.NaN) }).success).toBe(false)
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

  // El dueño aprobó publicar las 11 notas el 2026-12-20 (D-059).
  it('las notas aprobadas no son borrador', () => {
    const aprobadas = [
      'cargar-una-pyme-que-conoces.md',
      'cartel-con-qr-para-tu-local.md',
      'como-encontrar-una-pyme.md',
      'comprar-directo-a-la-pyme.md',
      'datos-abiertos-del-directorio.md',
      'link-para-la-bio-de-instagram.md',
      'pedir-un-cambio-en-tu-ficha.md',
      'proveedores-para-tu-empresa.md',
      'publicar-mi-negocio-gratis.md',
      'pymes-por-ciudad.md',
      'pymes-que-dan-factura.md'
    ]
    for (const f of aprobadas) {
      const frontmatter = readFileSync(join(CARPETA, f), 'utf8').split('---')[1] ?? ''
      expect(frontmatter, f).not.toMatch(/^borrador: true$/m)
    }
  })

  it('ninguna nota usa palabras prohibidas', () => {
    for (const f of archivos) expect(readFileSync(join(CARPETA, f), 'utf8')).not.toMatch(PROHIBIDAS)
  })

  it('las palabras prohibidas se buscan como palabras enteras', () => {
    expect('Buscá por localidad o por ciudad.').not.toMatch(PROHIBIDAS)
    expect('Una pyme de calidad.').toMatch(PROHIBIDAS)
    expect('Los líderes del rubro.').toMatch(PROHIBIDAS)
    expect('Soluciones para tu casa.').toMatch(PROHIBIDAS)
  })

  it('/blog es un slug reservado', () => {
    expect(SLUGS_RESERVADOS).toContain('blog')
  })
})

/** El nodo que no es la Organization. */
const nodo = (ld: Record<string, unknown>, tipo: string) =>
  (ld['@graph'] as Record<string, unknown>[]).find((n) => n['@type'] === tipo) as Record<string, unknown>

describe('JSON-LD del blog', () => {
  const n = nota('como-buscar', '2026-12-19')

  it('jsonLdNota sin imagen: BlogPosting con los campos de la spec y sin image', () => {
    const posteo = nodo(jsonLdNota(n), 'BlogPosting')
    const url = `${SITE_URL}/blog/como-buscar`
    expect(posteo).toMatchObject({
      headline: 'Nota como-buscar',
      description: 'Una bajada',
      datePublished: '2026-12-19',
      url,
      mainEntityOfPage: url,
      inLanguage: 'es-PY',
      author: { '@id': `${SITE_URL}/#organizacion` },
      publisher: { '@id': `${SITE_URL}/#organizacion` }
    })
    expect(posteo).not.toHaveProperty('image')
    expect(nodo(jsonLdNota(n), 'Organization')).toBeDefined()
  })

  it('jsonLdNota con imagen: la URL absoluta', () => {
    const imagen = `${SITE_URL}/_astro/portada.webp`
    expect(nodo(jsonLdNota(n, imagen), 'BlogPosting').image).toBe(imagen)
  })

  it('jsonLdBlog: un BlogPosting por nota, en el orden que llegan', () => {
    const blog = nodo(jsonLdBlog([n, nota('otra', '2026-12-01')]), 'Blog')
    expect(blog).toMatchObject({
      url: `${SITE_URL}/blog`,
      inLanguage: 'es-PY',
      publisher: { '@id': `${SITE_URL}/#organizacion` }
    })
    expect(blog.blogPost).toEqual([
      expect.objectContaining({
        headline: 'Nota como-buscar',
        url: `${SITE_URL}/blog/como-buscar`,
        datePublished: '2026-12-19'
      }),
      expect.objectContaining({ headline: 'Nota otra', url: `${SITE_URL}/blog/otra`, datePublished: '2026-12-01' })
    ])
  })
  it('jsonLdBlog sin notas publicadas: sin blogPost vacío', () => {
    expect(nodo(jsonLdBlog([]), 'Blog')).not.toHaveProperty('blogPost')
  })
})
