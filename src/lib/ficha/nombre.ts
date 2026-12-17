/**
 * Nombre corto para los títulos ("Doña Rosa vende y también compra").
 * Saca la palabra del rubro del principio y la sociedad del final. Si lo que queda
 * arranca con "de", "y", etc. o no queda nada, deja el nombre entero: mejor largo que raro.
 */
const RUBROS = new Set([
  'almacén',
  'carpintería',
  'comercial',
  'confecciones',
  'confitería',
  'consultora',
  'despensa',
  'distribuidora',
  'farmacia',
  'ferretería',
  'gráfica',
  'imprenta',
  'librería',
  'metalúrgica',
  'mueblería',
  'panadería',
  'panificados',
  'taller',
  'tienda',
  'veterinaria'
])
const UNIONES = new Set(['de', 'del', 'y', 'e', 'para', 'con'])
const SOCIEDAD = /[\s,]+(s\.?\s?a\.?|s\.?\s?r\.?\s?l\.?|e\.?\s?a\.?\s?s\.?)$/i

export function nombreCorto(nombre: string): string {
  const limpio = nombre.trim().replace(SOCIEDAD, '').trim()
  const [primera, ...resto] = limpio.split(/\s+/)
  if (!primera || resto.length === 0) return limpio
  if (!RUBROS.has(primera.toLocaleLowerCase('es'))) return limpio
  if (UNIONES.has((resto[0] ?? '').toLocaleLowerCase('es'))) return limpio
  return resto.join(' ')
}
