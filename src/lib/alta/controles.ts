/**
 * Controles comunes de los formularios públicos (alta y pedidos de cambio o baja):
 * Turnstile, hash de la IP con sal y tope de envíos por hora.
 * Se anota el envío antes de contar: así cuentan también los rechazados y los que llegan juntos.
 */
import { contarEnvios, registrarEnvio } from './base'
import type { BaseD1 } from './tipos'

export const MAX_ENVIOS_POR_HORA = 5
/** El formulario manda el token de Turnstile en este encabezado, para verificarlo antes de leer el cuerpo. */
export const ENCABEZADO_TURNSTILE = 'cf-turnstile-response'

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export const responder = (estado: number, cuerpo: object) =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  })

/** SHA-256 de la sal más la IP, en hexadecimal. La IP no se guarda nunca. */
export async function hashIp(sal: string, ip: string): Promise<string> {
  const datos = new TextEncoder().encode(sal + ip)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', datos))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Formato de datetime('now') de SQLite, en UTC. */
export const comoSqlite = (d: Date) => d.toISOString().replace('T', ' ').slice(0, 19)

/** Verificador de Turnstile contra Cloudflare. Sin secreto o sin token no deja pasar a nadie. */
export function verificadorTurnstile(secreto: string | undefined) {
  return async (token: string, ip: string): Promise<boolean> => {
    if (!secreto || !token) return false
    const form = new FormData()
    form.set('secret', secreto)
    form.set('response', token)
    form.set('remoteip', ip)
    const res = await fetch(SITEVERIFY, { method: 'POST', body: form })
    if (!res.ok) return false
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  }
}

export interface DepsControles {
  verificarTurnstile: (token: string, ip: string) => Promise<boolean>
  /** Sal secreta para el hash de la IP. */
  sal: string
  ahora: () => Date
}

/**
 * Turnstile y tope por IP. Devuelve la respuesta de rechazo (403 o 429), o el hash de la IP si pasó.
 * El tope se comparte entre los formularios: cuenta en la tabla envios.
 */
export async function controlarEnvio(
  pedido: Request,
  db: BaseD1,
  d: DepsControles
): Promise<{ rechazo: Response } | { hash: string }> {
  const ip = pedido.headers.get('CF-Connecting-IP') ?? 'desconocida'
  const token = pedido.headers.get(ENCABEZADO_TURNSTILE) ?? ''
  if (!(await d.verificarTurnstile(token, ip))) return { rechazo: responder(403, { ok: false, error: 'turnstile' }) }
  const hash = await hashIp(d.sal, ip)
  await registrarEnvio(db, hash)
  const haceUnaHora = comoSqlite(new Date(d.ahora().getTime() - 60 * 60 * 1000))
  if ((await contarEnvios(db, hash, haceUnaHora)) > MAX_ENVIOS_POR_HORA) {
    return { rechazo: responder(429, { ok: false, error: 'limite' }) }
  }
  return { hash }
}
