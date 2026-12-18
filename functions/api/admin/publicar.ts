/**
 * Cloudflare Pages Function: POST /api/admin/publicar. El botón "Publicar ahora" del panel:
 * llama al Deploy Hook con las fichas pendientes, aunque se haya publicado hace poco (D-040).
 */
import { type EntornoAcceso, verificarAcceso } from '../../../src/lib/alta/panel/acceso'
import { publicar } from '../../../src/lib/alta/panel/publicar'
import { responder } from '../../../src/lib/alta/panel/respuesta'
import type { BaseD1 } from '../../../src/lib/alta/tipos'

interface Entorno extends EntornoAcceso {
  DB?: BaseD1
  DEPLOY_HOOK_URL?: string
}

export const onRequestPost = async ({ request, env }: { request: Request; env: Entorno }): Promise<Response> => {
  const acceso = await verificarAcceso(request, env)
  if (acceso instanceof Response) return acceso
  if (!env.DB) return responder(503, { ok: false, error: 'Falta la base de datos.' })
  const r = await publicar(env.DB, env.DEPLOY_HOOK_URL, fetch, undefined, { forzar: true })
  return r.ok ? responder(200, { ok: true }) : responder(502, { ok: false, error: r.mensaje })
}
