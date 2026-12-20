/** Lo que los pedidos de cambio o baja leen y escriben en D1. */
import type { BaseD1 } from '../alta/tipos'
import type { Pedido } from './esquema'

/** Si el slug es de una ficha publicada (estado aprobada). */
export async function esFichaAprobada(db: BaseD1, slug: string): Promise<boolean> {
  const fila = await db
    .prepare("SELECT 1 AS si FROM fichas WHERE slug = ? AND estado = 'aprobada' LIMIT 1")
    .bind(slug)
    .first<{ si: number }>()
  return fila !== null
}

export async function guardarPedido(db: BaseD1, p: Pedido & { id: string; ipHash: string }): Promise<void> {
  await db
    .prepare('INSERT INTO pedidos (id, slug, motivo, mensaje, contacto, ip_hash) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(p.id, p.slug, p.motivo, p.mensaje ?? null, p.contacto, p.ipHash)
    .run()
}
