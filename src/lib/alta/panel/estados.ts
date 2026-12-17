/**
 * Qué puede hacer el dueño con una ficha según su estado. Lo usan las Functions del panel
 * (para no aceptar una acción que no corresponde) y la isla (para mostrar solo esos botones).
 */

export const ESTADOS = ['recibida', 'correccion', 'aprobada', 'rechazada'] as const
export type Estado = (typeof ESTADOS)[number]

export const ACCIONES = [
  'aprobar',
  'aprobar-socia',
  'verificar',
  'quitar-verificada',
  'correccion',
  'rechazar',
  'editar'
] as const
export type Accion = (typeof ACCIONES)[number]

const SIEMPRE: readonly Accion[] = ['editar', 'verificar', 'quitar-verificada']

const POR_ESTADO: Record<Estado, readonly Accion[]> = {
  recibida: ['aprobar', 'aprobar-socia', 'correccion', 'rechazar'],
  correccion: ['aprobar', 'aprobar-socia', 'correccion', 'rechazar'],
  // Una publicada se puede bajar; el slug queda guardado por si vuelve.
  aprobada: ['rechazar'],
  rechazada: ['aprobar', 'aprobar-socia', 'correccion']
}

export function puede(estado: Estado, accion: Accion): boolean {
  return SIEMPRE.includes(accion) || POR_ESTADO[estado].includes(accion)
}

export const MOTIVOS_CORRECCION = [
  'El logo no se ve bien',
  'Faltan fotos o no son del negocio',
  'El WhatsApp no responde',
  'La descripción no dice qué vendés',
  'Otro'
] as const

// Rechazar acepta además los de corrección (por si no tiene arreglo); "Otro" queda al final.
export const MOTIVOS_RECHAZO = [
  'No es una pyme',
  'Está repetida',
  'Los datos no son reales',
  ...MOTIVOS_CORRECCION
] as const
