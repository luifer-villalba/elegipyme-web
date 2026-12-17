/**
 * Chequeos automáticos de una solicitud (spec §5): lo que el panel muestra al lado
 * de cada ficha para que el dueño decida rápido. Puro: la base la consulta base.ts.
 */
import type { Ficha, Privado } from '../ficha/esquema'
import { distancia, normalizar } from '../texto'
import { LOGO_MINIMO } from './imagen'

export type CruceSocia = 'coincide' | 'no-coincide' | 'revisar' | null

export interface Chequeos {
  /** Textos para el dueño, uno por ficha parecida: 'Mismo WhatsApp que "Dulces Mirta"'. */
  duplicados: string[]
  celular: boolean
  logo: 'ok' | 'chico'
  /** Cruce con el padrón de socias; null si no dijo que es socia. */
  socia: CruceSocia
}

/** Lo que la base devuelve de cada ficha ya cargada para comparar. */
export interface Candidata {
  id: string
  nombre: string
  whatsapp?: string
  ruc?: string
}

const RELLENO = new Set(['sa', 'srl', 'eirl', 'sacei', 'saeca', 'de', 'del', 'la', 'el', 'los', 'las', 'y'])

/** Nombre sin tildes, puntuación ni palabras que no distinguen ("S.A.", "de", "la"). */
function nucleo(nombre: string): string {
  return normalizar(nombre)
    .replace(/\./g, '')
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !RELLENO.has(p))
    .join(' ')
}

export function nombreParecido(a: string, b: string): boolean {
  const x = nucleo(a)
  const y = nucleo(b)
  if (!x || !y) return false
  if (x === y) return true
  const [corto, largo] = x.length <= y.length ? [x, y] : [y, x]
  if (corto.length >= 5 && largo.includes(corto)) return true
  return corto.length >= 6 && distancia(x, y) <= 2
}

export function armarChequeos(entrada: {
  ficha: Ficha
  privado: Privado
  logo: { ancho: number; alto: number }
  candidatas: Candidata[]
  padron: CruceSocia
}): Chequeos {
  const { ficha, privado, logo, candidatas, padron } = entrada
  const whatsapp = ficha.whatsapp?.whatsapp
  const duplicados = candidatas.flatMap((c) => {
    if (whatsapp && c.whatsapp === whatsapp) return [`Mismo WhatsApp que "${c.nombre}"`]
    if (privado.ruc && c.ruc === privado.ruc) return [`Mismo RUC que "${c.nombre}"`]
    if (nombreParecido(ficha.nombre, c.nombre)) return [`Nombre parecido a "${c.nombre}"`]
    return []
  })
  return {
    duplicados,
    celular: whatsapp !== undefined,
    logo: Math.min(logo.ancho, logo.alto) < LOGO_MINIMO ? 'chico' : 'ok',
    socia: padron
  }
}
