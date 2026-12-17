/**
 * Hasta dónde llega una pyme: el texto de la ficha y el "¿Llega a tu ciudad?" de la isla.
 * No importa nada de Node: lo usa el navegador.
 */
import { CIUDADES_CENTRAL } from '../../data/ciudades'
import type { Cobertura } from './esquema'
import { enLista } from './horario'

/** "  San Lorénzo " → "san lorenzo". La ñ se vuelve n: nadie escribe "Ñemby" igual dos veces. */
export const normalizarCiudad = (c: string): string =>
  c
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

const CENTRAL = new Set(CIUDADES_CENTRAL.map(normalizarCiudad))

/** ¿Llega a esa ciudad? Compara sin tildes ni mayúsculas. */
export function llegaA(cobertura: Cobertura, ciudadPyme: string | undefined, ciudad: string): boolean {
  const buscada = normalizarCiudad(ciudad)
  switch (cobertura.tipo) {
    case 'ciudad':
      return ciudadPyme !== undefined && normalizarCiudad(ciudadPyme) === buscada
    case 'ciudades':
      return (cobertura.ciudades ?? []).some((c) => normalizarCiudad(c) === buscada)
    case 'central':
      return CENTRAL.has(buscada)
    case 'pais':
      return true
  }
}

/** El texto de la cobertura. undefined si es "solo en su ciudad" y la ciudad no está cargada. */
export function textoCobertura(cobertura: Cobertura, ciudadPyme: string | undefined): string | undefined {
  switch (cobertura.tipo) {
    case 'ciudad':
      return ciudadPyme ? `Solo en ${ciudadPyme}` : undefined
    case 'ciudades': {
      const ciudades = cobertura.ciudades ?? []
      if (ciudades.length === 0) return undefined
      return ciudades.length === 1 ? `Solo en ${ciudades[0]}` : enLista(ciudades)
    }
    case 'central':
      return 'Asunción y todo Central'
    case 'pais':
      return 'Todo el país'
  }
}
