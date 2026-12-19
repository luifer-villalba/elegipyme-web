/** Datos estructurados schema.org LocalBusiness de la ficha. Solo lo que existe: nada vacío. */
import { GRATIS, SITE_NAME, SITE_URL } from '../config'
import { PREGUNTAS } from '../data/que-es'
import { rubroPorSlug } from '../data/rubros'
import { fechaIso, LICENCIA } from './datos-abiertos/ficha-publica'
import type { Cobertura, Horarios } from './ficha/esquema'
import { TEXTO_PAGOS } from './ficha/textos'
import type { Socio } from './ficha/vista'
import { urlFicha } from './presentacion'

const DIAS_EN_INGLES: Record<keyof Horarios, string> = {
  lu: 'Monday',
  ma: 'Tuesday',
  mi: 'Wednesday',
  ju: 'Thursday',
  vi: 'Friday',
  sa: 'Saturday',
  do: 'Sunday'
}

/** Una entrada por franja; ninguna si no hay horarios. */
function horariosLd(horarios: Horarios | undefined): Record<string, string>[] {
  return Object.entries(DIAS_EN_INGLES).flatMap(([dia, ingles]) =>
    (horarios?.[dia as keyof Horarios] ?? []).map((f) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ingles,
      opens: f.abre,
      closes: f.cierra
    }))
  )
}

const ciudad = (name: string) => ({ '@type': 'City', name })

/** Hasta dónde llega. undefined si no se sabe (cobertura "solo en su ciudad" sin ciudad, lista vacía). */
function areaLd(cobertura: Cobertura | undefined, ciudadPyme: string | undefined): unknown {
  switch (cobertura?.tipo) {
    case 'ciudad':
      return ciudadPyme ? ciudad(ciudadPyme) : undefined
    case 'ciudades': {
      const ciudades = cobertura.ciudades ?? []
      if (ciudades.length === 0) return undefined
      return ciudades.length === 1 ? ciudad(ciudades[0]) : ciudades.map(ciudad)
    }
    case 'central':
      return [ciudad('Asunción'), { '@type': 'AdministrativeArea', name: 'Central' }]
    case 'pais':
      return { '@type': 'Country', name: 'Paraguay' }
    default:
      return undefined
  }
}

/** Solo links https: las rutas locales de muestra (/muestra/…) no van a Google. */
const esHttps = (v: string | undefined): v is string => v?.startsWith('https://') === true

export function datosEstructurados(s: Socio, portada: string): Record<string, unknown> {
  const f = s.ficha
  const imagenPortada = new URL(portada, SITE_URL).href
  const logo = esHttps(s.logo) ? s.logo : undefined
  const datos: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${urlFicha(s.slug)}#negocio`,
    name: s.nombre,
    url: urlFicha(s.slug),
    image: logo ? [imagenPortada, logo] : imagenPortada,
    knowsAbout: rubroPorSlug(s.rubro).nombre
  }
  if (s.socia) datos.memberOf = { '@type': 'Organization', name: 'Asomipymes', url: 'https://asomipymes.org.py' }
  if (s.descripcion) datos.description = s.descripcion
  if (logo) datos.logo = logo
  if (s.telefono) datos.telephone = s.telefono.llamar
  if (s.email) datos.email = s.email
  if (s.ciudad) {
    datos.address = {
      '@type': 'PostalAddress',
      addressLocality: s.ciudad,
      ...(s.barrio ? { streetAddress: s.barrio } : {}),
      addressCountry: 'PY'
    }
  }
  const horarios = horariosLd(f.horarios)
  if (horarios.length > 0) datos.openingHoursSpecification = horarios
  if (f.pagos && f.pagos.length > 0) datos.paymentAccepted = f.pagos.map((p) => TEXTO_PAGOS[p]).join(', ')
  const area = areaLd(f.cobertura, s.ciudad)
  if (area) datos.areaServed = area
  if (f.desde !== undefined) datos.foundingDate = String(f.desde)
  const mismos = [s.web, ...s.redes.map((r) => r.url)].filter(Boolean)
  if (mismos.length > 0) datos.sameAs = mismos
  return datos
}

const ID_ORGANIZACION = `${SITE_URL}/#organizacion`
const URL_QUE_ES = `${SITE_URL}/que-es`

/** El nodo Organization, el mismo en el inicio y en /que-es. */
function organizacionLd(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': ID_ORGANIZACION,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.svg`,
    description: `Directorio de pymes de Paraguay. ${GRATIS}.`,
    subjectOf: { '@type': 'AboutPage', '@id': `${URL_QUE_ES}#pagina`, url: URL_QUE_ES }
  }
}

/** JSON-LD del sitio (solo el inicio): Organization + WebSite con búsqueda. */
export function jsonLdSitio(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizacionLd(),
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#sitio`,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'es-PY',
        publisher: { '@id': ID_ORGANIZACION },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/buscar?q={search_term_string}` },
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  }
}

/** JSON-LD de /que-es: Organization + AboutPage + FAQPage (de PREGUNTAS) + Dataset de los datos abiertos. */
export function jsonLdQueEs(fecha: Date): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizacionLd(),
      {
        '@type': 'AboutPage',
        '@id': `${URL_QUE_ES}#pagina`,
        url: URL_QUE_ES,
        name: `Qué es ${SITE_NAME}`,
        inLanguage: 'es-PY',
        about: { '@id': ID_ORGANIZACION }
      },
      {
        '@type': 'FAQPage',
        '@id': `${URL_QUE_ES}#preguntas`,
        url: URL_QUE_ES,
        inLanguage: 'es-PY',
        mainEntity: PREGUNTAS.map((p) => ({
          '@type': 'Question',
          name: p.pregunta,
          url: `${URL_QUE_ES}#${p.id}`,
          acceptedAnswer: { '@type': 'Answer', text: p.respuesta }
        }))
      },
      {
        '@type': 'Dataset',
        '@id': `${URL_QUE_ES}#datos`,
        name: `Fichas de ${SITE_NAME}`,
        description: `Las fichas públicas de las pymes de ${SITE_NAME}, en JSON y en texto. Los datos públicos del directorio son abiertos, con licencia ${LICENCIA.nombre}.`,
        url: URL_QUE_ES,
        inLanguage: 'es-PY',
        isAccessibleForFree: true,
        license: LICENCIA.url,
        creator: { '@id': ID_ORGANIZACION },
        dateModified: fechaIso(fecha),
        distribution: [
          { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${SITE_URL}/datos/fichas.json` },
          { '@type': 'DataDownload', encodingFormat: 'text/plain', contentUrl: `${SITE_URL}/llms-full.txt` }
        ]
      }
    ]
  }
}

const URL_BLOG = `${SITE_URL}/blog`

/** URL pública de una nota del blog. */
export const urlNota = (id: string): string => `${URL_BLOG}/${id}`

/** La fecha de una nota (AAAA-MM-DD, guardada a medianoche UTC) tal como se escribió. */
export const fechaNota = (fecha: Date): string => fecha.toISOString().slice(0, 10)

/** Lo que el JSON-LD necesita de una nota: el id y su frontmatter. */
interface NotaLd {
  id: string
  data: { titulo: string; bajada: string; fecha: Date }
}

/** JSON-LD de /blog/<id>: Organization + BlogPosting. `imagenUrl` (absoluta) solo si la nota tiene imagen. */
export function jsonLdNota(nota: NotaLd, imagenUrl?: string): Record<string, unknown> {
  const url = urlNota(nota.id)
  const posteo: Record<string, unknown> = {
    '@type': 'BlogPosting',
    '@id': `${url}#nota`,
    headline: nota.data.titulo,
    description: nota.data.bajada,
    datePublished: fechaNota(nota.data.fecha),
    url,
    mainEntityOfPage: url,
    inLanguage: 'es-PY',
    author: { '@id': ID_ORGANIZACION },
    publisher: { '@id': ID_ORGANIZACION },
    isPartOf: { '@id': `${URL_BLOG}#blog` }
  }
  if (imagenUrl) posteo.image = imagenUrl
  return { '@context': 'https://schema.org', '@graph': [organizacionLd(), posteo] }
}

/** JSON-LD de /blog: Organization + Blog con un BlogPosting por nota publicada. */
export function jsonLdBlog(notas: readonly NotaLd[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizacionLd(),
      {
        '@type': 'Blog',
        '@id': `${URL_BLOG}#blog`,
        name: `Notas de ${SITE_NAME}`,
        url: URL_BLOG,
        inLanguage: 'es-PY',
        publisher: { '@id': ID_ORGANIZACION },
        ...(notas.length > 0 && {
          blogPost: notas.map((n) => ({
            '@type': 'BlogPosting',
            '@id': `${urlNota(n.id)}#nota`,
            headline: n.data.titulo,
            url: urlNota(n.id),
            datePublished: fechaNota(n.data.fecha)
          }))
        })
      }
    ]
  }
}
