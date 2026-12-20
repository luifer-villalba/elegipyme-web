/**
 * Cloudflare Pages Function: GET /api/admin/pedidos. Los pedidos de cambio o baja, los nuevos primero,
 * con el nombre de la pyme y el id de su ficha. Trae el contacto de quien pide (privado): solo detrás
 * de Access. Si la tabla pedidos no existe, la lista sale vacía. Acceso: ver src/lib/alta/panel/acceso.ts.
 */
import { type EntornoAcceso, verificarAcceso } from '../../../src/lib/alta/panel/acceso'
import { responder } from '../../../src/lib/alta/panel/respuesta'
import type { BaseD1 } from '../../../src/lib/alta/tipos'
import { listarPedidos } from '../../../src/lib/pedidos/panel'

interface Entorno extends EntornoAcceso {
  DB?: BaseD1
}

export const onRequestGet = async ({ request, env }: { request: Request; env: Entorno }): Promise<Response> => {
  const acceso = await verificarAcceso(request, env)
  if (acceso instanceof Response) return acceso
  if (!env.DB) return responder(503, { ok: false, error: 'Falta la base de datos.' })
  return responder(200, { ok: true, pedidos: await listarPedidos(env.DB) })
}
