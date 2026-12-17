/** Datos estructurados schema.org LocalBusiness de la ficha. Solo lo que existe: nada vacío. */
import { GRATIS, SITE_NAME, SITE_URL } from '../config'
import { rubroPorSlug } from '../data/rubros'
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

/** JSON-LD del sitio (solo el inicio): Organization + WebSite con búsqueda. */
export function jsonLdSitio(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organizacion`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/favicon.svg`,
        description: `Directorio de pymes de Paraguay. ${GRATIS}.`
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#sitio`,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'es-PY',
        publisher: { '@id': `${SITE_URL}/#organizacion` },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/buscar?q={search_term_string}` },
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  }
}
