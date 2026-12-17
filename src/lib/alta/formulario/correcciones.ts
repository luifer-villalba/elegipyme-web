/**
 * Correcciones automáticas de lo que escribe la persona en el formulario de alta.
 * Lógica pura: el formulario muestra el aviso y deja confirmar o cambiar.
 */
import type { Ficha } from '../../ficha/esquema'
import { limpiarUrl, parsearTelefono, suavizarMayusculas, texto } from '../../ficha/limpieza'

export interface Correccion {
  valor: string
  aviso?: string
}

/** Espacios repetidos y de los bordes afuera; mayúsculas sostenidas a oración, con aviso. */
export function corregirTexto(valor: string): Correccion {
  const limpio = valor.replace(/\s+/g, ' ').trim()
  const suave = suavizarMayusculas(limpio) ?? limpio
  if (suave !== limpio) return { valor: suave, aviso: `Lo pasamos a "${suave}". ¿Está bien?` }
  return { valor: limpio }
}

/** Agrega https:// si falta. Si no se puede leer como link, lo deja como lo escribieron. */
export function corregirLink(valor: string): Correccion {
  const t = texto(valor) ?? ''
  const completa = limpiarUrl(t)
  if (!completa) return { valor: t }
  // new URL agrega "/" al final de un dominio pelado; si no lo escribieron, no lo mostramos.
  const url =
    !t.endsWith('/') && completa.endsWith('/') && new URL(completa).pathname === '/' ? completa.slice(0, -1) : completa
  if (/^https:\/\//i.test(t)) return { valor: url }
  if (/^http:\/\//i.test(t)) return { valor: url, aviso: 'Lo pasamos a https://.' }
  return { valor: url, aviso: 'Le agregamos https:// al principio.' }
}

export type LecturaWhatsapp = { ok: true; mostrar: string; valor: Ficha['whatsapp'] } | { ok: false; mensaje: string }

const MSJ_FIJO = 'Ese número es de línea fija. Para WhatsApp escribí un celular, como 0981 123 456.'
const MSJ_DIGITO = 'Al número le falta un dígito. Tiene que ser como 0981 123 456.'
const MSJ_GENERAL = 'No pudimos leer el número. Tiene que ser un celular, como 0981 123 456.'

export function leerWhatsapp(valor: string): LecturaWhatsapp {
  const tel = parsearTelefono(valor)
  if (tel?.whatsapp) return { ok: true, mostrar: `+595 ${tel.mostrar.slice(1)}`, valor: tel }
  if (tel) return { ok: false, mensaje: MSJ_FIJO }
  // Celular paraguayo: 9 dígitos que empiezan con 9, después del 0 o el 595.
  const local = valor.replace(/\D/g, '').replace(/^(?:595|0)/, '')
  if (/^9\d{4,7}$/.test(local)) return { ok: false, mensaje: MSJ_DIGITO }
  return { ok: false, mensaje: MSJ_GENERAL }
}

/** RUC con guion (80012345-6) o cédula solo con números (se aceptan puntos). */
export function leerDocumento(valor: string): { ruc: string } | { cedula: string } | { error: string } {
  const t = valor.trim()
  if (/^\d{5,9}-\d$/.test(t)) return { ruc: t }
  if (/^\d{1,3}(\.\d{3})+$/.test(t) || /^\d{5,9}$/.test(t)) return { cedula: t.replace(/\./g, '') }
  return { error: 'Escribí el RUC con el guion (80012345-6) o la cédula solo con números.' }
}
