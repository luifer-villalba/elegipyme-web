/** Datos estructurados schema.org LocalBusiness de la ficha. Solo lo que existe. */
import { SITE_URL } from '../config'
import { rubroPorSlug } from '../data/rubros'
import { urlFicha } from './presentacion'
import type { Socio } from './ficha/vista'

export function datosEstructurados(s: Socio, portada: string): Record<string, unknown> {
  const datos: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${urlFicha(s.slug)}#negocio`,
    name: s.nombre,
    url: urlFicha(s.slug),
    image: new URL(portada, SITE_URL).href,
    knowsAbout: rubroPorSlug(s.rubro).nombre
  }
  if (s.socia) datos.memberOf = { '@type': 'Organization', name: 'Asomipymes', url: 'https://asomipymes.org.py' }
  if (s.descripcion) datos.description = s.descripcion
  if (s.logo) datos.logo = s.logo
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
  const mismos = [s.web, ...s.redes.map((r) => r.url)].filter(Boolean)
  if (mismos.length > 0) datos.sameAs = mismos
  return datos
}
