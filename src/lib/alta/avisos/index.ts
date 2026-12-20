/**
 * Cuándo sale cada aviso. Las Functions los corren con waitUntil: nada de esto
 * frena la respuesta ni la cambia si falla.
 */
import type { Sitio } from '../panel/mensajes'
import { type Email, emailAprobada, emailCorreccion, emailNueva, emailRecibida } from './plantillas'
import { type EntornoAvisos, enviarEmail } from './resend'

export interface AvisoNuevo {
  id: string
  datos: Record<string, unknown>
  privado: Record<string, unknown>
  chequeos: unknown
}

/**
 * El sitio para los links de los emails. Las Functions no pueden importar src/config.ts (lee
 * process.env, que no existe en un Worker): leen PUBLIC_SITE_URL de su propio entorno.
 */
export function sitioDe(env: { PUBLIC_SITE_URL?: string }): Sitio {
  const url = env.PUBLIC_SITE_URL?.trim()
  return {
    nombre: 'Entre Pymes',
    url: url && /^https:\/\/\S+$/.test(url) ? url.replace(/\/+$/, '') : 'https://entrepymes.com.py'
  }
}

type Enviar = (para: string | undefined, email: Email) => Promise<unknown>

const emailDe = (p: unknown): string | undefined => {
  const e = (p as { contactoEmail?: unknown } | null)?.contactoEmail
  return typeof e === 'string' && e.trim() ? e.trim() : undefined
}

/** Solicitud nueva: al dueño con todo, a la pyme la copia (si dejó email). */
export async function avisarNueva(env: EntornoAvisos, sitio: Sitio, a: AvisoNuevo, f?: typeof fetch): Promise<void> {
  const enviar: Enviar = (para, email) => enviarEmail(env, para, email, f)
  await Promise.all([
    enviar(env.AVISOS_DUENIO, emailNueva(a, sitio)),
    emailDe(a.privado) && enviar(emailDe(a.privado), emailRecibida(a, sitio))
  ])
}

interface FichaPanel {
  slug: string | null
  datos: unknown
  privado: unknown
  eventos: { accion: string; detalle: unknown }[]
}

/** Después de una acción del panel que salió bien. Rechazar no avisa por email (lo decide el dueño). */
export async function avisarAccion(
  env: EntornoAvisos,
  sitio: Sitio,
  ficha: FichaPanel,
  accion: string,
  f?: typeof fetch
): Promise<void> {
  const para = emailDe(ficha.privado)
  if (!para) return
  const datos = (ficha.datos ?? {}) as Record<string, unknown>
  const privado = (ficha.privado ?? null) as Record<string, unknown> | null
  let email: Email | undefined
  if ((accion === 'aprobar' || accion === 'aprobar-socia') && ficha.slug)
    email = emailAprobada({ datos, privado, slug: ficha.slug }, sitio)
  if (accion === 'correccion') {
    const ultimo = [...ficha.eventos].reverse().find((e) => e.accion === 'correccion')
    const m = (ultimo?.detalle ?? {}) as { motivo?: string; nota?: string }
    email = emailCorreccion({ datos, privado, motivo: m.motivo, nota: m.nota }, sitio)
  }
  if (email) await enviarEmail(env, para, email, f)
}
