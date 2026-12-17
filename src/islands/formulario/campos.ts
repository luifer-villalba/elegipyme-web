/**
 * Lógica de los campos del formulario que no toca el DOM: etiquetas, contadores,
 * montos en guaraníes, precios y textos de aviso. La usa index.ts.
 */
import { corregirTexto } from '../../lib/alta/formulario/correcciones'
import type { ErrorDeCampo } from '../../lib/alta/recibir'

/** Suma lo escrito (separado por comas) a la lista, sin repetir y sin pasar de `max`. */
export function sumarEtiquetas(
  lista: string[],
  escrito: string,
  max: number,
  largo = 60
): { lista: string[]; aviso?: string } {
  const nueva = [...lista]
  let aviso: string | undefined
  for (const parte of escrito.split(',')) {
    const valor = corregirTexto(parte).valor.slice(0, largo).trim()
    if (!valor) continue
    if (nueva.some((v) => v.toLocaleLowerCase('es') === valor.toLocaleLowerCase('es'))) continue
    if (nueva.length >= max) {
      aviso = `Ya tenés ${max}. Sacá uno para sumar otro.`
      break
    }
    nueva.push(valor)
  }
  return aviso ? { lista: nueva, aviso } : { lista: nueva }
}

export function textoQuedan(valor: string, max: number): string {
  const quedan = Math.max(0, max - valor.length)
  if (quedan === 0) return 'No te quedan letras'
  return quedan === 1 ? 'Te queda 1 letra' : `Te quedan ${quedan} letras`
}

/** "120.000", "Gs. 25 000" → número; vacío, cero o sin dígitos → undefined. */
export function leerGuaranies(texto: string): number | undefined {
  const sinMoneda = texto.replace(/gs\.?/i, '')
  if (/[^\d.\s]/.test(sinMoneda)) return undefined
  const n = Number(sinMoneda.replace(/[.\s]/g, ''))
  return Number.isInteger(n) && n > 0 ? n : undefined
}

/** Filas de la tabla de precios → lo que va al borrador. Una fila a medias queda para que el esquema la marque. */
export function preciosDeFilas(filas: { que: string; desde: string }[]): { que?: string; desde?: number }[] {
  const precios: { que?: string; desde?: number }[] = []
  for (const fila of filas) {
    const que = corregirTexto(fila.que).valor
    const desde = leerGuaranies(fila.desde)
    if (!que && desde === undefined && !fila.desde.trim()) continue
    precios.push({ ...(que ? { que } : {}), ...(desde !== undefined ? { desde } : {}) })
  }
  return precios
}

/** El aviso de "Seguir" cuando falta algo: el primer faltante y cuántos más. */
export function avisoDelPaso(errores: ErrorDeCampo[]): string {
  if (errores.length === 0) return ''
  const [primero] = errores
  const mas = errores.length - 1
  if (mas === 0) return primero.mensaje
  return `${primero.mensaje} Y ${mas === 1 ? 'falta 1 cosa más' : `faltan ${mas} cosas más`} en este paso.`
}

export function textoReanudar(ficha: { nombre?: string }): string {
  const nombre = ficha.nombre?.trim()
  return nombre ? `Tenés una ficha a medio cargar de ${nombre}.` : 'Tenés una ficha a medio cargar.'
}
