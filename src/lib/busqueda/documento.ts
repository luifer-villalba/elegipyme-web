/**
 * Lo que el buscador indexa y muestra de cada socio. Se hornea en
 * /indice-busqueda.json y lo carga la isla recién cuando la persona escribe.
 */
import { rubroPorSlug } from '../../data/rubros'
import { claseAvatar } from '../presentacion'
import type { Socio } from '../ficha/vista'
import { contenidoTarjeta } from '../tarjeta'
import { iniciales } from '../texto'
import type { DocBusqueda } from './campos'

export type { DocBusqueda } from './campos'
export { PESOS } from './campos'

export function aDocumento(s: Socio): DocBusqueda {
  const vendeA = s.ficha.vendeA ?? []
  const rubro = rubroPorSlug(s.rubro).nombre
  const tarjeta = contenidoTarjeta({ ...s, rubroNombre: rubro })
  return {
    id: s.slug,
    nombre: s.nombre,
    servicios: s.servicios.join(', '),
    especialidad: s.especialidad ?? '',
    descripcion: s.descripcion ?? '',
    rubro,
    rubroSlug: s.rubro,
    ciudad: s.ciudad ?? '',
    whatsapp: s.telefono?.whatsapp ?? '',
    logo: s.logo ?? '',
    iniciales: iniciales(s.nombre),
    avatar: claseAvatar(s.slug),
    socia: s.socia,
    extra: [
      ...(s.ficha.masPedido ?? []),
      ...(s.ficha.precios ?? []).map((p) => p.que),
      ...(s.ficha.certificaciones ?? []),
      ...(s.ficha.rubrosSecundarios ?? []).map((r) => rubroPorSlug(r).nombre)
    ].join(', '),
    productos: tarjeta.productos,
    ...(tarjeta.masProductos > 0 && { masProductos: tarjeta.masProductos }),
    lineas: tarjeta.lineas,
    ...(tarjeta.horarios && { horarios: tarjeta.horarios }),
    ...(s.foto && { portada: s.foto }),
    completitud: RANGO[s.nivel ?? 'ninguno'],
    ...(vendeA.includes('empresas') && { empresas: true }),
    ...(s.ficha.factura && { factura: true }),
    ...((vendeA.includes('mayoristas') || vendeA.includes('revendedores')) && { mayor: true }),
    ...(s.ficha.cobertura && { cobertura: s.ficha.cobertura })
  }
}

const RANGO = { destacable: 3, completa: 2, lista: 1, ninguno: 0 } as const
