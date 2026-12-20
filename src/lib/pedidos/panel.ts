/**
 * Los pedidos de cambio o baja en el panel /admin (detrás de Access): la lista y "Marcar atendido".
 * Trae el contacto de quien pide, que es privado: solo lo usan las Functions de /api/admin/*.
 * Si la tabla pedidos todavía no está en D1 (falta la migración 0004), la lista sale vacía
 * y el panel sigue andando.
 */
import type { Resultado } from '../alta/panel/acciones'
import type { BaseD1 } from '../alta/tipos'
import type { FilaPedido } from './vista-panel'

const sinTabla = (e: unknown) => /no such table/i.test(String((e as Error)?.message ?? e))

const mal = (estado: number, error: string): Resultado => ({ estado, cuerpo: { ok: false, error } })

/** Los nuevos primero y, dentro de cada grupo, el más reciente arriba. Con el nombre y el id de la ficha. */
export async function listarPedidos(db: BaseD1): Promise<FilaPedido[]> {
  let filas: Record<string, unknown>[]
  try {
    const r = await db
      .prepare(
        `SELECT p.id, p.slug, p.motivo, p.mensaje, p.contacto, p.estado, p.creado,
          f.id AS ficha, json_extract(f.datos, '$.nombre') AS nombre
        FROM pedidos p LEFT JOIN fichas f ON f.slug = p.slug
        ORDER BY CASE p.estado WHEN 'nuevo' THEN 0 ELSE 1 END, p.creado DESC, p.id
        LIMIT 200`
      )
      .all<Record<string, unknown>>()
    filas = r.results
  } catch (e) {
    if (sinTabla(e)) return []
    throw e
  }
  return filas.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    motivo: String(r.motivo),
    mensaje: (r.mensaje as string | null) ?? null,
    contacto: String(r.contacto),
    estado: r.estado === 'atendido' ? 'atendido' : 'nuevo',
    creado: String(r.creado),
    ficha: (r.ficha as string | null) ?? null,
    nombre: (r.nombre as string | null) ?? null
  }))
}

/** POST /api/admin/pedidos/:id con { accion: 'atendido' }. Un doble toque da 409. */
export async function atenderPedido(db: BaseD1, id: string, accion: string): Promise<Resultado> {
  if (accion !== 'atendido') return mal(400, 'Esa acción no existe.')
  let fila: { estado: string } | null
  try {
    fila = await db.prepare('SELECT estado FROM pedidos WHERE id = ?').bind(id).first<{ estado: string }>()
  } catch (e) {
    if (sinTabla(e)) return mal(404, 'No encontramos ese pedido.')
    throw e
  }
  if (!fila) return mal(404, 'No encontramos ese pedido.')
  if (fila.estado !== 'nuevo') return mal(409, 'Ese pedido ya estaba atendido.')
  await db.prepare("UPDATE pedidos SET estado = 'atendido' WHERE id = ? AND estado = 'nuevo'").bind(id).run()
  return { estado: 200, cuerpo: { ok: true } }
}
