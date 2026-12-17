/**
 * Cloudflare Pages Function: GET /api/admin/fichas?estado=recibida | ?pendiente=1.
 * La cola del panel. Sin datos privados. Acceso: ver src/lib/alta/panel/acceso.ts.
 */
import { listarFichas } from '../../../src/lib/alta/panel/acciones'
import { type EntornoAcceso, verificarAcceso } from '../../../src/lib/alta/panel/acceso'
import { ESTADOS, type Estado } from '../../../src/lib/alta/panel/estados'
import { responder } from '../../../src/lib/alta/panel/respuesta'
import type { BaseD1 } from '../../../src/lib/alta/tipos'

interface Entorno extends EntornoAcceso {
  DB?: BaseD1
}

export const onRequestGet = async ({ request, env }: { request: Request; env: Entorno }): Promise<Response> => {
  const acceso = await verificarAcceso(request, env)
  if (acceso instanceof Response) return acceso
  if (!env.DB) return responder(503, { ok: false, error: 'Falta la base de datos.' })
  const url = new URL(request.url)
  const pedido = url.searchParams.get('estado')
  const estado = (ESTADOS as readonly string[]).includes(pedido ?? '') ? (pedido as Estado) : undefined
  const fichas = await listarFichas(env.DB, { estado, pendiente: url.searchParams.get('pendiente') === '1' })
  return responder(200, { ok: true, fichas })
}
