/**
 * Topes y mensajes de los pedidos de cambio o baja. Sin dependencias: lo importan el esquema
 * (servidor) y la isla de /pedir-cambio (navegador), así no se desincronizan.
 */
export const MOTIVOS = ['cambio', 'baja', 'otro'] as const
export const MAX_MENSAJE = 500
export const SLUG_PEDIDO = /^[a-z0-9-]{1,120}$/

export const MSJ_SLUG = 'No encontramos esa ficha.'
export const MSJ_MOTIVO = 'Elegí qué querés pedir.'
export const MSJ_MENSAJE = `Como mucho ${MAX_MENSAJE} letras.`
export const MSJ_CONTACTO = 'Dejanos tu WhatsApp o tu email.'
export const MSJ_CONTACTO_MAL = 'Revisá el WhatsApp o el email.'
