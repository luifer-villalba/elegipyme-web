import { slugificar } from '../../texto'
import type { Borrador } from './borrador'
import { armarPrivado } from './borrador'

export interface Fin {
  /** "La revisamos y te avisamos por WhatsApp al 0981 123 456." */
  aviso: string
  /** El link que va a tener la ficha, sin https://; vacío si el nombre no da un slug. */
  link: string
}

/**
 * Lo que dice la pantalla de "Recibimos tu ficha". El link es una estimación:
 * el slug se fija al aprobar (puede cambiar si ya existe otro igual).
 */
export function textoFin(b: Borrador, sitio: string): Fin {
  const privado = armarPrivado(b)
  const wa = privado.contactoWhatsapp as { mostrar?: unknown } | undefined
  const numero = typeof wa?.mostrar === 'string' ? wa.mostrar : ''
  const aviso = numero
    ? `La revisamos y te avisamos por WhatsApp al ${numero}.`
    : 'La revisamos y te avisamos por WhatsApp.'
  const slug = slugificar(String(b.ficha.nombre ?? ''))
  const host = sitio.replace(/^https?:\/\//, '').replace(/\/+$/, '')
  return { aviso, link: slug ? `${host}/${slug}` : '' }
}
