/**
 * Quién entra al panel. Cloudflare Access pone delante el login, pero cada Function lo vuelve a
 * comprobar: si Access quedara mal configurado, el panel sigue cerrado.
 *
 * Sin las tres variables responde 503 (nunca abierto). JWT ausente, mal firmado, de otra
 * aplicación, de otro equipo o vencido: 401. Email que no está en la lista: 403.
 */
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose'

export interface EntornoAcceso {
  ACCESS_EQUIPO?: string
  ACCESS_AUD?: string
  ACCESS_EMAILS?: string
}

import { responder } from './respuesta'

const json = (status: number, error: string) => responder(status, { ok: false, error })

// Una por equipo y por instancia del Worker: jose guarda las claves y las renueva solo.
const remotos = new Map<string, JWTVerifyGetKey>()
function clavesDe(equipo: string): JWTVerifyGetKey {
  let c = remotos.get(equipo)
  if (!c) {
    c = createRemoteJWKSet(new URL(`https://${equipo}.cloudflareaccess.com/cdn-cgi/access/certs`))
    remotos.set(equipo, c)
  }
  return c
}

/** Un POST del panel: mismo origen y cuerpo JSON (lo que manda src/islands/panel/api.ts). */
function delPanel(request: Request): boolean {
  const tipo = request.headers.get('Content-Type') ?? ''
  if (!/^application\/json\b/i.test(tipo)) return false
  const origen = request.headers.get('Origin')
  if (origen) return origen === new URL(request.url).origin
  return request.headers.get('Sec-Fetch-Site') === 'same-origin'
}

export async function verificarAcceso(
  request: Request,
  env: EntornoAcceso,
  claves?: JWTVerifyGetKey
): Promise<{ email: string } | Response> {
  const equipo = env.ACCESS_EQUIPO?.trim()
  const aud = env.ACCESS_AUD?.trim()
  const permitidos = (env.ACCESS_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  if (!equipo || !aud || permitidos.length === 0) return json(503, 'El panel todavía no está configurado.')

  // CSRF: un formulario de otro sitio no puede mandar JSON ni poner nuestro Origin.
  if (request.method !== 'GET' && request.method !== 'HEAD' && !delPanel(request))
    return json(403, 'Este pedido no salió del panel.')

  const jwt = request.headers.get('Cf-Access-Jwt-Assertion')
  if (!jwt) return json(401, 'Entrá de nuevo al panel.')
  let email: string
  try {
    const { payload } = await jwtVerify(jwt, claves ?? clavesDe(equipo), {
      audience: aud,
      issuer: `https://${equipo}.cloudflareaccess.com`
    })
    if (typeof payload.email !== 'string') return json(401, 'Entrá de nuevo al panel.')
    email = payload.email.toLowerCase()
  } catch {
    return json(401, 'Entrá de nuevo al panel.')
  }
  if (!permitidos.includes(email)) return json(403, 'Tu cuenta no tiene acceso al panel.')
  return { email }
}
