import { describe, expect, it } from 'vitest'
import muestras from '../src/data/fichas-muestra.json'
import camposPrivados from '../src/lib/ficha/campos-privados.json'
import type { Ficha, FichaGuardada } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'
import { GRATIS, SITE_URL } from '../src/config'
import { PREGUNTAS } from '../src/data/que-es'
import { LICENCIA } from '../src/lib/datos-abiertos/ficha-publica'
import { datosEstructurados, jsonLdQueEs, jsonLdSitio } from '../src/lib/schema'

const PORTADA = '/portadas/og/x.png'

/** Ficha mínima con lo que se le agregue. */
function ld(datos: Partial<Ficha>) {
  const f = {
    id: 'x',
    slug: 'x',
    socia: false,
    verificada: true,
    nivel: null,
    datos: { nombre: 'Pyme X', rubro: 'alimentos', ...datos }
  } as FichaGuardada
  return datosEstructurados(aVista(f, 2026), PORTADA)
}

describe('JSON-LD de la ficha', () => {
  it('horarios del lunes de 8:00 a 12:00: una entrada Monday', () => {
    expect(ld({ horarios: { lu: [{ abre: '08:00', cierra: '12:00' }] } }).openingHoursSpecification).toEqual([
      { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Monday', opens: '08:00', closes: '12:00' }
    ])
  })
  it('horario cortado y domingo: una entrada por franja', () => {
    const h = ld({
      horarios: {
        lu: [
          { abre: '08:00', cierra: '12:00' },
          { abre: '14:00', cierra: '18:30' }
        ],
        do: [{ abre: '09:00', cierra: '11:00' }]
      }
    }).openingHoursSpecification as { dayOfWeek: string; opens: string }[]
    expect(h.map((e) => `${e.dayOfWeek} ${e.opens}`)).toEqual(['Monday 08:00', 'Monday 14:00', 'Sunday 09:00'])
  })
  it('formas de pago con los textos de la ficha', () => {
    expect(ld({ pagos: ['efectivo', 'qr'] }).paymentAccepted).toBe('Efectivo, Pago con QR')
  })
  it('cobertura: ciudades, Central y todo el país', () => {
    expect(ld({ cobertura: { tipo: 'ciudades', ciudades: ['Luque', 'Limpio'] } }).areaServed).toEqual([
      { '@type': 'City', name: 'Luque' },
      { '@type': 'City', name: 'Limpio' }
    ])
    expect(ld({ cobertura: { tipo: 'pais' } }).areaServed).toEqual({ '@type': 'Country', name: 'Paraguay' })
    expect(ld({ cobertura: { tipo: 'central' } }).areaServed).toEqual([
      { '@type': 'City', name: 'Asunción' },
      { '@type': 'AdministrativeArea', name: 'Central' }
    ])
    expect(ld({ cobertura: { tipo: 'ciudad' }, ciudad: 'Itauguá' }).areaServed).toEqual({
      '@type': 'City',
      name: 'Itauguá'
    })
  })
  it('año de inicio como foundingDate', () => {
    expect(ld({ desde: 2009 }).foundingDate).toBe('2009')
  })
  it('logo https: va en logo e image; la portada sigue', () => {
    const d = ld({ logo: 'https://cdn.example.com/logo.png' })
    expect(d.logo).toBe('https://cdn.example.com/logo.png')
    expect(d.image).toEqual([
      expect.stringMatching(/^https:\/\/.+\/portadas\/og\/x\.png$/),
      'https://cdn.example.com/logo.png'
    ])
  })
  it('logo local de muestra: nunca en el JSON-LD', () => {
    const d = ld({ logo: '/muestra/x-logo.svg' })
    expect(d.logo).toBeUndefined()
    expect(JSON.stringify(d)).not.toContain('/muestra/')
    expect(d.image).toMatch(/^https:\/\//)
  })
  it('sin datos: ningún campo nuevo, ningún arreglo vacío', () => {
    const d = ld({ cobertura: { tipo: 'ciudad' }, horarios: {}, pagos: [] })
    for (const campo of ['openingHoursSpecification', 'paymentAccepted', 'areaServed', 'foundingDate', 'logo']) {
      expect(d).not.toHaveProperty(campo)
    }
    expect(ld({ cobertura: { tipo: 'ciudades', ciudades: [] } })).not.toHaveProperty('areaServed')
  })
  it('las muestras: ningún dato privado ni ruta local', () => {
    for (const f of muestras as FichaGuardada[]) {
      const texto = JSON.stringify(datosEstructurados(aVista(f, 2026, { muestra: true }), PORTADA))
      for (const clave of camposPrivados as string[]) expect(texto).not.toContain(`"${clave}"`)
      expect(texto).not.toContain('"/muestra/')
      expect(texto).not.toContain('[]')
    }
  })
})

describe('JSON-LD del sitio', () => {
  type Nodo = {
    '@type': string
    description?: string
    potentialAction?: { target: { urlTemplate: string } }
  }
  const grafo = jsonLdSitio()['@graph'] as Nodo[]
  const nodo = (tipo: string) => grafo.find((n) => n['@type'] === tipo)

  it('tiene Organization y WebSite', () => {
    expect(grafo.map((n) => n['@type'])).toEqual(expect.arrayContaining(['Organization', 'WebSite']))
  })

  it('la Organization dice que es gratis para siempre', () => {
    expect(nodo('Organization')?.description).toContain(GRATIS)
  })

  it('el WebSite tiene SearchAction hacia /buscar', () => {
    expect(nodo('WebSite')?.potentialAction?.target.urlTemplate).toBe(`${SITE_URL}/buscar?q={search_term_string}`)
  })
})

describe('JSON-LD de /que-es', () => {
  type Nodo = {
    '@type': string
    mainEntity?: { name: string; acceptedAnswer: { text: string } }[]
    license?: string
    dateModified?: string
    distribution?: { contentUrl: string; encodingFormat: string }[]
  }
  const grafo = jsonLdQueEs(new Date('2026-12-19T15:00:00Z'))['@graph'] as Nodo[]
  const nodo = (tipo: string) => grafo.find((n) => n['@type'] === tipo)

  it('tiene Organization, AboutPage, FAQPage y Dataset', () => {
    expect(grafo.map((n) => n['@type'])).toEqual(
      expect.arrayContaining(['Organization', 'AboutPage', 'FAQPage', 'Dataset'])
    )
  })

  it('el FAQPage tiene una pregunta por cada una de PREGUNTAS, con su respuesta', () => {
    const preguntas = nodo('FAQPage')?.mainEntity ?? []
    expect(preguntas).toHaveLength(PREGUNTAS.length)
    expect(preguntas.map((p) => p.name)).toEqual(PREGUNTAS.map((p) => p.pregunta))
    expect(preguntas.map((p) => p.acceptedAnswer.text)).toEqual(PREGUNTAS.map((p) => p.respuesta))
  })

  it('el Dataset lleva la licencia, la fecha del build y fichas.json en distribution', () => {
    const datos = nodo('Dataset')
    expect(datos?.license).toBe(LICENCIA.url)
    expect(datos?.dateModified).toBe('2026-12-19')
    expect(datos?.distribution?.map((d) => d.contentUrl)).toEqual(
      expect.arrayContaining([`${SITE_URL}/datos/fichas.json`, `${SITE_URL}/llms-full.txt`])
    )
  })

  it('la Organization es la misma que la del inicio y apunta a /que-es', () => {
    const delInicio = (jsonLdSitio()['@graph'] as Nodo[]).find((n) => n['@type'] === 'Organization')
    expect(nodo('Organization')).toEqual(delInicio)
    expect(delInicio).toMatchObject({ subjectOf: { '@type': 'AboutPage', url: `${SITE_URL}/que-es` } })
  })
})
