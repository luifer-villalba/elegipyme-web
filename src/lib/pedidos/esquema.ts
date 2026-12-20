/**
 * El pedido de cambio o baja que manda el dueño de un negocio desde su ficha.
 * Que el slug sea de una ficha aprobada se controla en D1 (ver recibir.ts): acá solo la forma.
 */
import { z } from 'astro/zod'
import { limpiarEmail, parsearTelefono } from '../ficha/limpieza'
import {
  MAX_MENSAJE,
  MOTIVOS,
  MSJ_CONTACTO,
  MSJ_CONTACTO_MAL,
  MSJ_MENSAJE,
  MSJ_MOTIVO,
  MSJ_SLUG,
  SLUG_PEDIDO
} from './textos'

export { MAX_MENSAJE, MOTIVOS }

/** WhatsApp (queda como +595…) o email (queda en minúscula). undefined si no es ninguno. */
export function limpiarContacto(v: string): string | undefined {
  const email = limpiarEmail(v)
  if (email) return email
  if (v.includes('@')) return undefined
  return parsearTelefono(v)?.llamar
}

export const pedidoSchema = z.object({
  slug: z.string().trim().regex(SLUG_PEDIDO, MSJ_SLUG),
  motivo: z.enum(MOTIVOS, MSJ_MOTIVO),
  mensaje: z
    .string()
    .trim()
    .max(MAX_MENSAJE, MSJ_MENSAJE)
    .optional()
    .transform((m) => m || undefined),
  contacto: z
    .string(MSJ_CONTACTO)
    .trim()
    .min(1, MSJ_CONTACTO)
    .max(120, MSJ_CONTACTO)
    .transform((c, ctx) => {
      const limpio = limpiarContacto(c)
      if (!limpio) {
        ctx.addIssue({ code: 'custom', message: MSJ_CONTACTO_MAL })
        return z.NEVER
      }
      return limpio
    })
})

export type Pedido = z.infer<typeof pedidoSchema>
