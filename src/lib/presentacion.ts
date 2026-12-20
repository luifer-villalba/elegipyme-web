/** Cómo se muestra un socio: textos derivados, links y rutas. Sin relleno: si no hay dato, undefined. */
import { SITE_HOST, SITE_URL } from '../config'
import { rubroPorSlug } from '../data/rubros'
import type { Socio } from './ficha/vista'

/** "Actividad" de la portada y de las tarjetas: especialidad, o el primer servicio. */
export function actividad(s: Socio): string | undefined {
  return s.especialidad ?? s.servicios[0]
}

/** "Rubro · Ciudad", sin separadores sueltos si falta uno. */
export function rubroYCiudad(s: Pick<Socio, 'rubro' | 'ciudad'>): string {
  return [rubroPorSlug(s.rubro).nombre, s.ciudad].filter(Boolean).join(' · ')
}

export function urlMaps(s: Socio): string | undefined {
  if (!s.ciudad) return undefined
  const q = [s.nombre, s.barrio, s.ciudad, 'Paraguay'].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

/** La tarjeta de contacto de la ficha sale si hay teléfono, mapa (ciudad) o email; sin nada, no hay columna. */
export function hayContacto(s: Socio): boolean {
  return Boolean(s.telefono || urlMaps(s) || s.email)
}

/** "Cómo llegar" a una dirección: con el punto del mapa si está, si no con el texto. */
export function urlComoLlegar(d: { texto: string; lat?: number; lng?: number }): string {
  const q = d.lat !== undefined && d.lng !== undefined ? `${d.lat},${d.lng}` : `${d.texto}, Paraguay`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

export const rutaFicha = (slug: string) => `/${slug}`
export const urlFicha = (slug: string) => `${SITE_URL}/${slug}`
/** Link corto tal como se muestra y se copia: entrepymes.com.py/slug */
export const linkCorto = (slug: string) => `${SITE_HOST}/${slug}`

/** Los avatares de iniciales alternan terracota, oliva y gris, de forma estable por slug. */
export function claseAvatar(slug: string): string {
  let h = 0
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return ['bg-accion text-sobre-color', 'bg-oliva text-sobre-color', 'bg-gris text-texto'][h % 3]
}

export function aniosTexto(n: number | undefined): string | undefined {
  if (!n) return undefined
  return n === 1 ? '1 año de trayectoria' : `${n} años de trayectoria`
}

/** Dominio legible de una URL: "www.equipa.com.py/" → "equipa.com.py". */
export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** Lugar de la cabecera de la ficha: "Barrio, Ciudad", o lo que haya, o undefined. */
export function lugarCabecera(s: { barrio?: string; ciudad?: string }): string | undefined {
  const partes = [s.barrio, s.ciudad].filter(Boolean)
  return partes.length > 0 ? partes.join(', ') : undefined
}

/**
 * Imagen de la portada en la ficha. Las imágenes locales (las de muestra) van
 * tal cual; las fotos externas pasan por la portada generada, que ya las recorta.
 */
export function portadaCabecera(foto: string | undefined, generada: string): string {
  return foto?.startsWith('/') ? foto : generada
}
