/**
 * Normalización de texto compartida por el build, el buscador y los tests.
 * Puro y sin dependencias: lo importan las islas.
 */

/** Minúsculas y sin tildes. La ñ queda como n: "ñandutí" y "nanduti" son lo mismo. */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

/** Slug: sin tildes, en minúsculas, con guiones. */
export function slugificar(texto: string): string {
  return normalizar(texto)
    .replace(/&/g, ' y ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Palabras vacías: no suman al buscar. Incluye las que la gente escribe
 * antes de lo que busca ("busco", "necesito", "dónde venden").
 */
export const PALABRAS_VACIAS = new Set([
  'a',
  'al',
  'algo',
  'alguien',
  'busco',
  'buscando',
  'buscar',
  'comprar',
  'como',
  'con',
  'de',
  'del',
  'donde',
  'el',
  'empresa',
  'empresas',
  'en',
  'es',
  'hay',
  'la',
  'las',
  'lo',
  'los',
  'me',
  'mi',
  'necesito',
  'o',
  'para',
  'por',
  'que',
  'quien',
  'quiero',
  'se',
  'un',
  'una',
  'unos',
  'unas',
  'vende',
  'venden',
  'y'
])

/** Palabras del texto, normalizadas, en orden. */
export function palabras(texto: string | null | undefined): string[] {
  return normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/**
 * Raíz simple: plural y género. collares → collar, aros → aro, joyas → joya,
 * dorada/dorado → dorad. Las palabras de hasta 3 letras quedan igual
 * (aro, pan, oro), así "aro" nunca se confunde con "aroma" (arom).
 */
export function raiz(palabra: string): string {
  if (palabra.length <= 3) return palabra
  if (palabra.endsWith('ces')) return `${palabra.slice(0, -3)}z`
  if (/[rlnd]es$/.test(palabra)) return palabra.slice(0, -2)
  const singular = palabra.endsWith('s') ? palabra.slice(0, -1) : palabra
  return singular.length > 4 && /[ao]$/.test(singular) ? singular.slice(0, -1) : singular
}

/** Raíces del texto sin palabras vacías. */
export function raices(texto: string | null | undefined): string[] {
  return palabras(texto)
    .filter((p) => !PALABRAS_VACIAS.has(p))
    .map(raiz)
}

/** Distancia de Damerau-Levenshtein (una transposición cuenta 1). */
export function distancia(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  )
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[m][n]
}

/** Iniciales para el avatar: dos letras, de las dos primeras palabras con letras. */
export function iniciales(nombre: string): string {
  const ps = nombre
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((p) => /\p{L}/u.test(p))
  const letras = ps.length >= 2 ? `${ps[0][0]}${ps[1][0]}` : (ps[0] ?? nombre).slice(0, 2)
  return letras.toUpperCase()
}
