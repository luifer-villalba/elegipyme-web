/** Campos del índice y sus pesos. Sin imports: lo usa la isla del navegador. */
export interface DocBusqueda {
  id: string
  nombre: string
  servicios: string
  especialidad: string
  descripcion: string
  rubro: string
  rubroSlug: string
  ciudad: string
  whatsapp: string
  logo: string
  iniciales: string
  avatar: string
  /** Socia de Asomipymes (marca pública de la ficha): la tarjeta lleva el sello. */
  socia: boolean
  /** Lo más pedido, precios, certificaciones y rubros secundarios (EP-037). No va lo que la pyme busca comprar. */
  extra: string
  /** Para desempatar (D-009): 3 destacable, 2 completa, 1 lista, 0 sin nivel. No se indexa. */
  completitud: number
}

/** Campos indexados y su peso. */
export const PESOS = {
  nombre: 5,
  servicios: 8,
  especialidad: 4,
  descripcion: 1,
  extra: 2,
  rubro: 1
} as const

export type CampoIndexado = keyof typeof PESOS
