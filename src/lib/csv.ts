/**
 * Parser de CSV (RFC 4180): comillas dobles, comas y saltos de línea dentro de
 * campos entre comillas. Es lo que exporta Google Sheets.
 */
export function parsearCsv(texto: string): Record<string, string>[] {
  const filas: string[][] = []
  let fila: string[] = []
  let campo = ''
  let entreComillas = false
  const t = texto.replace(/^﻿/, '')

  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (entreComillas) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          campo += '"'
          i++
        } else {
          entreComillas = false
        }
      } else {
        campo += c
      }
    } else if (c === '"') {
      entreComillas = true
    } else if (c === ',') {
      fila.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      fila.push(campo)
      filas.push(fila)
      fila = []
      campo = ''
    } else {
      campo += c
    }
  }
  if (campo !== '' || fila.length > 0) {
    fila.push(campo)
    filas.push(fila)
  }

  const [encabezado, ...resto] = filas.filter((f) => f.some((v) => v.trim() !== ''))
  if (!encabezado) return []
  const columnas = encabezado.map((c) => c.trim())
  return resto.map((f) => Object.fromEntries(columnas.map((col, i) => [col, f[i] ?? ''])))
}
