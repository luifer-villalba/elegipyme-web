/**
 * Qué muestra la tarjeta de una pyme (estilo A): frase, descripción, hasta 3 productos y
 * hasta 3 líneas con ícono. Lo usan TarjetaSocio.astro y tarjeta-html.ts, así salen iguales.
 * No importa nada de Node: lo usa el navegador. Lo que falta no aparece.
 */
import type { Cobertura, Horarios } from './ficha/esquema'
import { estadoAhora } from './ficha/horario'

export type IconoLinea = 'mapa' | 'envio' | 'abierto' | 'factura' | 'calendario'
export interface LineaTarjeta {
  icono: IconoLinea
  texto: string
}
export interface ContenidoTarjeta {
  frase?: string
  descripcion?: string
  /** Hasta 3. */
  productos: string[]
  /** Los que no entran; 0 si ninguno. */
  masProductos: number
  /** Hasta 3, contando el lugar de "abierto". */
  lineas: LineaTarjeta[]
  /** Solo si una de las líneas es "abierto": la isla calcula el texto con la hora de Asunción. */
  horarios?: Horarios
}

/** Lo que dice la línea "abierto" mientras la isla no la llena. Va oculta: sin JS no se ve. */
export const TEXTO_ABIERTO = 'Horarios en la ficha'

const MAX_PRODUCTOS = 3
const MAX_LINEAS = 3
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
// Cualquier momento sirve: estadoAhora solo da undefined sin franjas o si abre toda la semana sin corte.
const UN_MOMENTO = new Date(Date.UTC(2026, 0, 5, 12))

export function contenidoTarjeta(s: {
  rubroNombre: string
  especialidad?: string
  descripcion?: string
  servicios: string[]
  ciudad?: string
  barrio?: string
  ficha: { horarios?: Horarios; factura?: boolean; desde?: number; cobertura?: Cobertura }
}): ContenidoTarjeta {
  const frase = s.especialidad && !igual(s.especialidad, s.rubroNombre) ? s.especialidad : undefined
  const descripcion = s.descripcion && !(frase && igual(s.descripcion, frase)) ? s.descripcion : undefined

  const lineas: LineaTarjeta[] = []
  if (s.ciudad) lineas.push({ icono: 'mapa', texto: s.barrio ? `${s.ciudad} · ${s.barrio}` : s.ciudad })
  else {
    const envio = textoEnvio(s.ficha.cobertura)
    if (envio) lineas.push({ icono: 'envio', texto: envio })
  }
  const conHorario = estadoAhora(s.ficha.horarios, UN_MOMENTO) !== undefined
  if (conHorario) lineas.push({ icono: 'abierto', texto: TEXTO_ABIERTO })
  if (s.ficha.factura === true) lineas.push({ icono: 'factura', texto: 'Da factura' })
  if (s.ficha.desde) lineas.push({ icono: 'calendario', texto: `Desde ${s.ficha.desde}` })
  const visibles = lineas.slice(0, MAX_LINEAS)

  const contenido: ContenidoTarjeta = {
    productos: s.servicios.slice(0, MAX_PRODUCTOS),
    masProductos: Math.max(0, s.servicios.length - MAX_PRODUCTOS),
    lineas: visibles
  }
  if (frase) contenido.frase = frase
  if (descripcion) contenido.descripcion = descripcion
  if (visibles.some((l) => l.icono === 'abierto')) contenido.horarios = s.ficha.horarios
  return contenido
}

/** Sin ciudad, la tarjeta dice hasta dónde envía. undefined si no hay cobertura útil. */
export function textoEnvio(cobertura: Cobertura | undefined): string | undefined {
  switch (cobertura?.tipo) {
    case 'pais':
      return 'Envía a todo el país'
    case 'central':
      return 'Envía a Asunción y Central'
    case 'ciudades': {
      const ciudades = cobertura.ciudades ?? []
      if (ciudades.length === 0) return undefined
      return ciudades.length === 1 ? `Envía a ${ciudades[0]}` : `Envía a ${ciudades.length} ciudades`
    }
    default:
      return undefined
  }
}
