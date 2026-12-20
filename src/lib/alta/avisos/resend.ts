/**
 * Manda un email por la API de Resend. Nunca tira: un aviso que falla no puede frenar
 * un alta ni una aprobación. En el log va solo el status, nunca el destinatario.
 */
import type { Email } from './plantillas'

export interface EntornoAvisos {
  RESEND_API_KEY?: string
  /** Remitente verificado en Resend, como "Entre Pymes <avisos@entrepymes.com.py>". */
  AVISOS_DE?: string
  /** Email del dueño, para el aviso de ficha nueva. */
  AVISOS_DUENIO?: string
  /** Adónde van las respuestas de la pyme; si falta, al dueño. AVISOS_DE no tiene buzón. */
  AVISOS_RESPONDER?: string
  /** Para armar los links de los emails; si falta, https://entrepymes.com.py. */
  PUBLIC_SITE_URL?: string
}

export type ResultadoEnvio = 'enviado' | 'sin-config' | 'fallo'

export async function enviarEmail(
  env: EntornoAvisos,
  para: string | undefined,
  email: Email,
  f: typeof fetch = fetch
): Promise<ResultadoEnvio> {
  const clave = env.RESEND_API_KEY?.trim()
  const de = env.AVISOS_DE?.trim()
  const a = para?.trim()
  if (!clave || !de || !a) return 'sin-config'
  const responder = env.AVISOS_RESPONDER?.trim() || env.AVISOS_DUENIO?.trim()
  try {
    const r = await f('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: de,
        to: [a],
        subject: email.asunto,
        text: email.texto,
        html: email.html,
        ...(responder ? { reply_to: responder } : {})
      })
    })
    if (r.ok) return 'enviado'
    console.error('aviso: Resend respondió', r.status)
    return 'fallo'
  } catch {
    console.error('aviso: no se pudo llegar a Resend')
    return 'fallo'
  }
}
