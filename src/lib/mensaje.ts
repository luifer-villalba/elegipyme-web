/**
 * Textos fijos que también usa código que corre fuera del build (Functions de
 * Cloudflare, islas). Acá no se leen variables de entorno: config.ts sí, y
 * en un Worker `process` no existe.
 */

/** Mensaje que arranca la conversación de WhatsApp desde cualquier botón. */
export const MENSAJE_WHATSAPP = 'Hola, te encontré en Entre Pymes'
