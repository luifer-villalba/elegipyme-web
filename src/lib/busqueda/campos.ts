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
  /** Filtros de /buscar (EP-062). No se indexan; van solo si son ciertos, para que el índice no crezca. */
  empresas?: true
  factura?: true
  mayor?: true
  /** Lo que muestra la tarjeta (contenidoTarjeta). No se indexa: el texto ya está en servicios y en la ficha. */
  productos: string[]
  /** Los productos que no entran en la tarjeta; solo si hay. */
  masProductos?: number
  lineas: { icono: 'mapa' | 'envio' | 'abierto' | 'factura' | 'calendario'; texto: string }[]
  /** Solo si la tarjeta lleva la línea de abierto. */
  horarios?: Partial<Record<'lu' | 'ma' | 'mi' | 'ju' | 'vi' | 'sa' | 'do', { abre: string; cierra: string }[]>>
  /** Foto de portada para la franja de la tarjeta, si hay. */
  portada?: string
  /** Hasta dónde llega (igual que `Cobertura` de la ficha, repetido acá para no importar Zod). */
  cobertura?: { tipo: 'ciudad' | 'ciudades' | 'central' | 'pais'; ciudades?: string[] }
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
