/**
 * Limpieza de lo que carga una persona: texto, mayúsculas, teléfonos, links y emails.
 * Sirve para la planilla de antes y para el formulario de alta.
 */
import { z } from 'astro/zod'
import { MENSAJE_WHATSAPP } from '../../config'
import { linkWhatsApp } from './pedido'

export const telefonoSchema = z
  .object({
    /** 5959XXXXXXXX, para wa.me. Solo celulares. */
    whatsapp: z
      .string()
      .regex(/^5959\d{8}$/)
      .optional(),
    /** +595…, para tel:. */
    llamar: z.string().regex(/^\+595\d{7,10}$/),
    /** Como se lee en Paraguay: 0981 234 567. */
    mostrar: z.string().trim().min(1)
  })
  // Los tres tienen que ser el mismo número: lo que se lee es a donde llaman los botones.
  .refine((t) => t.whatsapp === undefined || t.llamar === `+${t.whatsapp}`, {
    message: 'El WhatsApp y el número para llamar no coinciden.',
    path: ['llamar']
  })
  .refine((t) => t.mostrar.replace(/\D/g, '') === `0${t.llamar.slice(4)}`, {
    message: 'El número que se muestra no es el mismo que el de llamar.',
    path: ['mostrar']
  })

export type Telefono = z.infer<typeof telefonoSchema>

/** Emojis, banderas y sus modificadores: el sitio no los muestra aunque vengan en la planilla. */
const EMOJIS = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\uFE0F|\u200D|\u20E3/gu

export const texto = (v: string | undefined): string | undefined => {
  const t = v?.replace(EMOJIS, ' ').replace(/\s+/g, ' ').trim()
  return t ? t : undefined
}

/** Un texto en mayúsculas sostenidas se pasa a oración: "VENTA DE ROPA" → "Venta de ropa". */
export function suavizarMayusculas(t: string | undefined): string | undefined {
  if (!t) return t
  const letras = t.replace(/[^\p{L}]/gu, '')
  if (letras.length < 4) return t
  const mayus = letras.replace(/[^\p{Lu}]/gu, '').length
  if (mayus / letras.length < 0.7) return t
  const bajo = t.toLowerCase()
  return bajo.replace(/(^|[.!?]\s+)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
}

export function limpiarUrl(v: string | undefined): string | undefined {
  const t = texto(v)
  if (!t) return undefined
  const conEsquema = /^https?:\/\//i.test(t) ? t : /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(t) ? `https://${t}` : undefined
  if (!conEsquema) return undefined
  try {
    const u = new URL(conEsquema)
    u.protocol = 'https:'
    return u.href
  } catch {
    return undefined
  }
}

export function limpiarEmail(v: string | undefined): string | undefined {
  const t = texto(v)?.toLowerCase()
  return t && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(t) ? t : undefined
}

/** Un número paraguayo suelto (solo dígitos) a formato internacional, o undefined. */
function numeroPy(d: string): { e164: string; movil: boolean } | undefined {
  let n = d
  if (/^09\d{8}$/.test(n)) n = `595${n.slice(1)}`
  else if (/^9\d{8}$/.test(n)) n = `595${n}`
  else if (/^0[1-8]\d{5,8}$/.test(n)) n = `595${n.slice(1)}`
  if (/^5959\d{8}$/.test(n)) return { e164: n, movil: true }
  if (/^595[1-8]\d{5,8}$/.test(n) && n.length >= 10 && n.length <= 13) return { e164: n, movil: false }
  return undefined
}

function mostrarNumero(e164: string): string {
  const local = `0${e164.slice(3)}`
  if (/^09\d{8}$/.test(local)) return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`
  const resto = local.slice(3)
  return `${local.slice(0, 3)} ${resto.length > 4 ? `${resto.slice(0, 3)} ${resto.slice(3)}` : resto}`
}

/**
 * Teléfono de la planilla (5959XXXXXXXX, con o sin ' adelante, o en formato
 * local) a lo que usa la ficha. Si vienen dos números pegados, se separan:
 * el celular va a WhatsApp y el primero a Llamar.
 */
export function parsearTelefono(valor: string | undefined): Telefono | undefined {
  const d = (valor ?? '').replace(/\D/g, '')
  if (!d) return undefined
  let numeros = [numeroPy(d)].filter((x) => x !== undefined)
  if (numeros.length === 0 && d.length >= 16) {
    for (let corte = 9; corte <= d.length - 6 && numeros.length === 0; corte++) {
      const a = numeroPy(d.slice(0, corte))
      const b = numeroPy(d.slice(corte))
      if (a && b) numeros = [a, b]
    }
  }
  if (numeros.length === 0) return undefined
  const movil = numeros.find((x) => x.movil)
  const primero = movil ?? numeros[0]
  return {
    whatsapp: movil?.e164,
    llamar: `+${primero.e164}`,
    mostrar: mostrarNumero(primero.e164)
  }
}

export function urlWhatsApp(numero: string, mensaje = MENSAJE_WHATSAPP): string {
  return linkWhatsApp(numero, mensaje)
}
