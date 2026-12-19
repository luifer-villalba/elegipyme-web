/**
 * Cruce pyme a pyme (EP-060): para cada cosa que una pyme busca comprar, qué
 * pymes del directorio la venden. Se calcula en el build con el mismo buscador
 * del sitio. Solo cuentan las coincidencias completas: mejor nada que una
 * sugerencia que no viene al caso.
 */
import type { Socio } from '../ficha/vista'
import { aDocumento } from './documento'
import { crearMotor, type Sinonimos } from './motor'

export const MAX_VENDEDORES = 3

export interface Vendedor {
  slug: string
  nombre: string
}

export interface Cruce {
  busca: string
  vendedores: Vendedor[]
}

/** Por slug: lo que busca cada pyme y quién lo vende. Las pymes sin "busca" no tienen entrada. */
export function cruzar(socios: Socio[], dic: Sinonimos): Map<string, Cruce[]> {
  const cruces = new Map<string, Cruce[]>()
  const compradoras = socios.filter((s) => (s.ficha.busca ?? []).length > 0)
  if (compradoras.length === 0) return cruces

  const porSlug = new Map(socios.map((s) => [s.slug, s]))
  const motor = crearMotor(socios.map(aDocumento), dic)

  for (const s of compradoras) {
    cruces.set(
      s.slug,
      (s.ficha.busca ?? []).map((busca) => {
        const respuesta = motor.buscar(busca)
        const vendedores = respuesta.parcial
          ? []
          : respuesta.resultados
              .map((h) => porSlug.get(h.id))
              // Nunca la misma pyme; las de muestra solo con las de muestra.
              .filter((v): v is Socio => v !== undefined && v.slug !== s.slug && v.muestra === s.muestra)
              .slice(0, MAX_VENDEDORES)
              .map((v) => ({ slug: v.slug, nombre: v.nombre }))
        return { busca, vendedores }
      })
    )
  }
  return cruces
}

export interface Compradora {
  slug: string
  nombre: string
  /** Slug del rubro, para el color de la tarjeta. */
  rubro: string
  ciudad?: string
  busca: string[]
}

/** EP-061: las pymes que cargaron lo que buscan comprar, para la página /compran. En el orden en que llegan. */
export function loQueCompran(socios: Socio[]): Compradora[] {
  return socios
    .filter((s) => (s.ficha.busca ?? []).length > 0)
    .map((s) => ({ slug: s.slug, nombre: s.nombre, rubro: s.rubro, ciudad: s.ciudad, busca: s.ficha.busca ?? [] }))
}
