/**
 * POST /api/pedidos: el dueño de un negocio pide un cambio en su ficha o que la saquemos.
 * Tamaño → Turnstile → límite por IP → lectura → validación → ficha aprobada → D1, en ese orden,
 * igual que recibirSolicitud. El contacto de quien pide es privado: solo va a la tabla pedidos.
 */
import { controlarEnvio, type DepsControles, responder } from '../alta/controles'
import type { BaseD1 } from '../alta/tipos'
import { pedidoSchema } from './esquema'
import { esFichaAprobada, guardarPedido } from './base'

/** Un pedido es texto corto: 500 letras de mensaje y poco más. */
export const MAX_BYTES_PEDIDO = 8 * 1024

export interface DependenciasPedido extends DepsControles {
  db?: BaseD1
  nuevoId: () => string
}

export interface ErrorDeCampo {
  campo: string
  mensaje: string
}

const NO_SE_PUDO_LEER: ErrorDeCampo = {
  campo: 'formulario',
  mensaje: 'No pudimos leer lo que mandaste. Recargá la página y probá de nuevo.'
}
const FICHA_DESCONOCIDA: ErrorDeCampo = { campo: 'slug', mensaje: 'No encontramos esa ficha.' }

const MUY_GRANDE = Symbol('muy-grande')

/** Lee el JSON cortando apenas pasa el tope, aunque el pedido no diga su largo (entonces da MUY_GRANDE). */
async function leerJson(pedido: Request): Promise<unknown> {
  if (!pedido.headers.get('content-type')?.startsWith('application/json') || !pedido.body) return undefined
  const lector = pedido.body.getReader()
  const trozos: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    total += value.byteLength
    if (total > MAX_BYTES_PEDIDO) {
      await lector.cancel()
      return MUY_GRANDE
    }
    trozos.push(value)
  }
  const bytes = new Uint8Array(total)
  let n = 0
  for (const t of trozos) {
    bytes.set(t, n)
    n += t.byteLength
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return undefined
  }
}

export async function recibirPedido(pedido: Request, d: DependenciasPedido): Promise<Response> {
  const { db } = d
  if (!db) return responder(503, { ok: false, error: 'sin-base' })
  try {
    if (Number(pedido.headers.get('content-length')) > MAX_BYTES_PEDIDO) {
      return responder(413, { ok: false, errores: [NO_SE_PUDO_LEER] })
    }
    const control = await controlarEnvio(pedido, db, d)
    if ('rechazo' in control) return control.rechazo

    const cuerpo = await leerJson(pedido)
    if (cuerpo === MUY_GRANDE) return responder(413, { ok: false, errores: [NO_SE_PUDO_LEER] })
    if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
      return responder(400, { ok: false, errores: [NO_SE_PUDO_LEER] })
    }
    const leido = pedidoSchema.safeParse(cuerpo)
    if (!leido.success) {
      const errores = leido.error.issues.map((i) => ({ campo: i.path.map(String).join('.'), mensaje: i.message }))
      return responder(400, { ok: false, errores })
    }
    if (!(await esFichaAprobada(db, leido.data.slug)))
      return responder(400, { ok: false, errores: [FICHA_DESCONOCIDA] })

    const id = d.nuevoId()
    await guardarPedido(db, { ...leido.data, id, ipHash: control.hash })
    return responder(201, { ok: true, id })
  } catch (error) {
    const detalle = error instanceof Error ? error.message : 'error desconocido'
    console.error('[pedidos]', detalle)
    // Sin la migración 0004 aplicada no hay dónde guardar: es lo mismo que no tener base.
    if (/no such table/i.test(detalle)) return responder(503, { ok: false, error: 'sin-base' })
    return responder(500, { ok: false, error: 'interno' })
  }
}
