/**
 * Qué tan completa está una ficha (spec §3, "Indicador de ficha completa").
 * lista: pasa la solicitud. completa: además fotos, pagos, envío y horarios
 * (si atiende en un local o con cita). destacable: además precios, preguntas,
 * año de inicio y lo que busca comprar.
 */
import { type Ficha, solicitudSchema } from '../ficha/esquema'

export type Nivel = 'lista' | 'completa' | 'destacable'

const hay = (v: unknown[] | undefined, minimo = 1) => (v?.length ?? 0) >= minimo

export function calcularNivel(f: Ficha): Nivel | null {
  if (!solicitudSchema.safeParse(f).success) return null
  const necesitaHorarios = f.atencion?.some((a) => a === 'local' || a === 'cita') ?? false
  const tieneHorarios = Object.values(f.horarios ?? {}).some((h) => hay(h))
  const completa = hay(f.fotos, 2) && hay(f.pagos) && hay(f.envio) && (!necesitaHorarios || tieneHorarios)
  if (!completa) return 'lista'
  const destacable = hay(f.precios) && hay(f.preguntas) && f.desde !== undefined && hay(f.busca)
  return destacable ? 'destacable' : 'completa'
}
