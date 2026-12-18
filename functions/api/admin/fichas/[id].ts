/**
 * Cloudflare Pages Function: GET /api/admin/fichas/:id (detalle con privados, chequeos e historia)
 * y POST /api/admin/fichas/:id con { accion, motivo?, nota?, datos? }.
 * Si la acción cambia algo publicado, llama al Deploy Hook después de responder.
 */
import { avisarAccion, sitioDe } from '../../../../src/lib/alta/avisos'
import type { EntornoAvisos } from '../../../../src/lib/alta/avisos/resend'
import { ejecutarAccion, obtenerFicha } from '../../../../src/lib/alta/panel/acciones'
import { type EntornoAcceso, verificarAcceso } from '../../../../src/lib/alta/panel/acceso'
import { publicar } from '../../../../src/lib/alta/panel/publicar'
import { responder } from '../../../../src/lib/alta/panel/respuesta'
import type { BaseD1 } from '../../../../src/lib/alta/tipos'

interface Entorno extends EntornoAcceso, EntornoAvisos {
  DB?: BaseD1
  DEPLOY_HOOK_URL?: string
}

interface Contexto {
  request: Request
  env: Entorno
  params: { id?: string | string[] }
  waitUntil(p: Promise<unknown>): void
}

const idDe = (params: Contexto['params']) => (Array.isArray(params.id) ? params.id[0] : params.id) ?? ''

export const onRequestGet = async ({ request, env, params }: Contexto): Promise<Response> => {
  const acceso = await verificarAcceso(request, env)
  if (acceso instanceof Response) return acceso
  if (!env.DB) return responder(503, { ok: false, error: 'Falta la base de datos.' })
  const ficha = await obtenerFicha(env.DB, idDe(params))
  return ficha ? responder(200, { ok: true, ficha }) : responder(404, { ok: false, error: 'No encontramos esa ficha.' })
}

export const onRequestPost = async ({ request, env, params, waitUntil }: Contexto): Promise<Response> => {
  const acceso = await verificarAcceso(request, env)
  if (acceso instanceof Response) return acceso
  if (!env.DB) return responder(503, { ok: false, error: 'Falta la base de datos.' })
  let cuerpo: Record<string, unknown>
  try {
    cuerpo = (await request.json()) as Record<string, unknown>
  } catch {
    return responder(400, { ok: false, error: 'No pudimos leer el pedido.' })
  }
  const r = await ejecutarAccion(env.DB, idDe(params), String(cuerpo?.accion ?? ''), cuerpo, acceso.email)
  // Se publica después de responder; si falla, queda pendiente y el panel muestra Publicar ahora (D-040).
  if (r.publicar) waitUntil(publicar(env.DB, env.DEPLOY_HOOK_URL))
  // El email a la pyme sale solo si la acción se hizo (un doble toque da 409 y no avisa dos veces).
  const accion = String(cuerpo?.accion ?? '')
  if (r.estado === 200 && ['aprobar', 'aprobar-socia', 'correccion'].includes(accion)) {
    const db = env.DB
    waitUntil(
      obtenerFicha(db, idDe(params))
        .then((f) => f && avisarAccion(env, sitioDe(env), f, accion))
        .catch(() => console.error('aviso: no se pudo leer la ficha'))
    )
  }
  return responder(r.estado, r.cuerpo)
}
