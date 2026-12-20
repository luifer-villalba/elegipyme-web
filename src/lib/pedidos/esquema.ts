/**
 * El pedido de cambio o baja que manda el dueño de un negocio desde su ficha.
 * Que el slug sea de una ficha aprobada se controla en D1 (ver recibir.ts): acá solo la forma.
 */
import { z } from 'astro/zod'
import { limpiarEmail, parsearTelefono } from '../ficha/limpieza'

export const MOTIVOS = ['cambio', 'baja', 'otro'] as const
export const MAX_MENSAJE = 500

/** WhatsApp (queda como +595…) o email (queda en minúscula). undefined si no es ninguno. */
export function limpiarContacto(v: string): string | undefined {
  const email = limpiarEmail(v)
  if (email) return email
  if (v.includes('@')) return undefined
  return parsearTelefono(v)?.llamar
}

export const pedidoSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{1,120}$/, 'No encontramos esa ficha.'),
  motivo: z.enum(MOTIVOS, 'Elegí qué querés pedir.'),
  mensaje: z
    .string()
    .trim()
    .max(MAX_MENSAJE, `Como mucho ${MAX_MENSAJE} letras.`)
    .optional()
    .transform((m) => m || undefined),
  contacto: z
    .string('Dejanos tu WhatsApp o tu email.')
    .trim()
    .min(1, 'Dejanos tu WhatsApp o tu email.')
    .max(120, 'Dejanos tu WhatsApp o tu email.')
    .transform((c, ctx) => {
      const limpio = limpiarContacto(c)
      if (!limpio) {
        ctx.addIssue({ code: 'custom', message: 'Revisá el WhatsApp o el email.' })
        return z.NEVER
      }
      return limpio
    })
})

export type Pedido = z.infer<typeof pedidoSchema>
