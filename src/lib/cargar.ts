/**
 * Lee los socios: de la planilla publicada (SHEET_CSV_URL) o, si no hay URL,
 * del CSV de ejemplo.
 *
 * Si hay URL y la descarga falla, el build falla. El CSV de ejemplo nunca es
 * un plan B: publicar datos viejos sin que nadie se entere es peor que un
 * build rojo (el sitio anterior sigue publicado).
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { SHEET_CSV_URL } from '../config'
import { parsearCsv } from './csv'
import { cargarFilas, type Resultado } from './socio'

// Desde la raíz del proyecto: en el build, import.meta.url apunta a dist/.
export const CSV_EJEMPLO = resolve(process.cwd(), 'src/data/socios-ejemplo.csv')

export async function leerCsv(url = SHEET_CSV_URL): Promise<{ texto: string; fuente: 'planilla' | 'ejemplo' }> {
  if (!url) return { texto: await readFile(CSV_EJEMPLO, 'utf8'), fuente: 'ejemplo' }
  const respuesta = await fetch(url, { redirect: 'follow' })
  if (!respuesta.ok)
    throw new Error(`No se pudo leer la planilla (${respuesta.status} ${respuesta.statusText}): ${url}`)
  const texto = await respuesta.text()
  if (/^\s*<(!doctype|html)/i.test(texto)) {
    throw new Error('SHEET_CSV_URL devolvió una página y no un CSV: publicá la pestaña como CSV, no como página web.')
  }
  return { texto, fuente: 'planilla' }
}

let cache: Promise<Resultado & { fuente: 'planilla' | 'ejemplo' }> | undefined

/** Se lee una sola vez por build, aunque lo pidan varias páginas. */
export function cargarSocios(): Promise<Resultado & { fuente: 'planilla' | 'ejemplo' }> {
  cache ??= leerCsv().then(({ texto, fuente }) => {
    const resultado = cargarFilas(parsearCsv(texto))
    if (resultado.socios.length === 0) throw new Error('La planilla no tiene ningún socio publicable.')
    return { ...resultado, fuente }
  })
  return cache
}
