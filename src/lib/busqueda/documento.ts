/**
 * Lo que el buscador indexa y muestra de cada socio. Se hornea en
 * /indice-busqueda.json y lo carga la isla recién cuando la persona escribe.
 */
import { rubroPorSlug } from '../../data/rubros'
import { claseAvatar } from '../presentacion'
import type { Socio } from '../socio'
import { iniciales } from '../texto'
import type { DocBusqueda } from './campos'

export type { DocBusqueda } from './campos'
export { PESOS } from './campos'

export function aDocumento(s: Socio): DocBusqueda {
  return {
    id: s.slug,
    nombre: s.nombre,
    servicios: s.servicios.join(', '),
    especialidad: s.especialidad ?? '',
    descripcion: s.descripcion ?? '',
    descripcionLarga: s.descripcionLarga ?? '',
    rubro: rubroPorSlug(s.rubro).nombre,
    rubroSlug: s.rubro,
    ciudad: s.ciudad ?? '',
    whatsapp: s.telefono?.whatsapp ?? '',
    logo: s.logo ?? '',
    iniciales: iniciales(s.nombre),
    avatar: claseAvatar(s.slug)
  }
}
