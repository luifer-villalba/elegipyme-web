/**
 * El slug que recibe una ficha al aprobarla. Se fija una sola vez: después ya hay carteles QR
 * impresos con esa dirección. Si choca con otra ficha o con una ruta del sitio, se le suma la
 * ciudad y, si todavía choca, un número.
 */
import { SLUGS_RESERVADOS } from '../../../data/slugs-reservados'
import { slugificar } from '../../texto'

export function slugLibre(nombre: string, ciudad: string | undefined, ocupados: ReadonlySet<string>): string {
  const base = slugificar(nombre)
  if (!base) throw new Error(`El nombre "${nombre}" no tiene letras ni números para armar la dirección.`)
  const reservados: readonly string[] = SLUGS_RESERVADOS
  const libre = (s: string) => !ocupados.has(s) && !reservados.includes(s)
  if (libre(base)) return base
  const conCiudad = ciudad ? `${base}-${slugificar(ciudad)}` : ''
  if (conCiudad && conCiudad !== `${base}-` && libre(conCiudad)) return conCiudad
  for (let n = 2; ; n++) if (libre(`${base}-${n}`)) return `${base}-${n}`
}
