/**
 * Cloudflare Pages Function: POST /api/solicitudes.
 * Adaptador fino: arma las dependencias con los bindings y le pasa el pedido a recibirSolicitud.
 * Bindings y variables: ver docs/cloudflare-alta.md, sección 4.
 */
import { avisarNueva, sitioDe } from '../../src/lib/alta/avisos'
import type { EntornoAvisos } from '../../src/lib/alta/avisos/resend'
import { recibirSolicitud } from '../../src/lib/alta/recibir'
import type { BaseD1, CajaR2 } from '../../src/lib/alta/tipos'

interface Entorno extends EntornoAvisos {
  DB?: BaseD1
  IMAGENES?: CajaR2
  IMAGENES_URL?: string
  TURNSTILE_SECRET?: string
  SAL_IP?: string
}

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

function verificador(secreto: string | undefined) {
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

export const onRequestPost = ({
  request,
  env,
  waitUntil
}: {
  request: Request
  env: Entorno
  waitUntil(p: Promise<unknown>): void
}): Promise<Response> => {
  // Sin sal no se guarda ningún hash de IP: se responde como si faltara la base.
  const listo = env.SAL_IP ? env : { ...env, DB: undefined }
  return recibirSolicitud(request, {
    db: listo.DB,
    imagenes: env.IMAGENES,
    urlImagenes: env.IMAGENES_URL?.replace(/\/+$/, ''),
    verificarTurnstile: verificador(env.TURNSTILE_SECRET),
    sal: env.SAL_IP ?? '',
    ahora: () => new Date(),
    nuevoId: () => crypto.randomUUID(),
    avisar: (a) => waitUntil(avisarNueva(env, sitioDe(env), a).catch(() => console.error('aviso: falló el envío')))
  })
}
