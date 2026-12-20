/**
 * Cloudflare Pages Function: POST /api/admin/pedidos/:id con { accion: 'atendido' }.
 * El botón "Marcar atendido" del panel. La baja no se hace acá: se rechaza la ficha desde su revisión.
 */
import { type EntornoAcceso, verificarAcceso } from '../../../../src/lib/alta/panel/acceso'
import { responder } from '../../../../src/lib/alta/panel/respuesta'
import type { BaseD1 } from '../../../../src/lib/alta/tipos'
import { atenderPedido } from '../../../../src/lib/pedidos/panel'

interface Entorno extends EntornoAcceso {
  DB?: BaseD1
}

interface Contexto {
  request: Request
  env: Entorno
  params: { id?: string | string[] }
}

const idDe = (params: Contexto['params']) => (Array.isArray(params.id) ? params.id[0] : params.id) ?? ''

export const onRequestPost = async ({ request, env, params }: Contexto): Promise<Response> => {
  const acceso = await verificarAcceso(request, env)
  if (acceso instanceof Response) return acceso
  if (!env.DB) return responder(503, { ok: false, error: 'Falta la base de datos.' })
  let cuerpo: Record<string, unknown>
  try {
    cuerpo = (await request.json()) as Record<string, unknown>
  } catch {
    return responder(400, { ok: false, error: 'No pudimos leer el pedido.' })
  }
  const r = await atenderPedido(env.DB, idDe(params), String(cuerpo?.accion ?? ''))
  return responder(r.estado, r.cuerpo)
}
