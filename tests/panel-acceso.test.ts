import { createLocalJWKSet, exportJWK, generateKeyPair, type JWK, SignJWT } from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'
import { verificarAcceso } from '../src/lib/alta/panel/acceso'

const ENV = { ACCESS_EQUIPO: 'equipo', ACCESS_AUD: 'aud-panel', ACCESS_EMAILS: 'duena@ejemplo.com, Otro@Ejemplo.com' }
const ISS = 'https://equipo.cloudflareaccess.com'

let buena: CryptoKey
let otra: CryptoKey
let jwks: ReturnType<typeof createLocalJWKSet>

beforeAll(async () => {
  const par = await generateKeyPair('RS256')
  buena = par.privateKey
  otra = (await generateKeyPair('RS256')).privateKey
  const publica: JWK = { ...(await exportJWK(par.publicKey)), kid: 'k1', alg: 'RS256' }
  jwks = createLocalJWKSet({ keys: [publica] })
})

const firmar = (
  clave: CryptoKey,
  cambios: { aud?: string; email?: string; exp?: string | number; iss?: string } = {}
) =>
  new SignJWT({ email: cambios.email ?? 'duena@ejemplo.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(cambios.iss ?? ISS)
    .setAudience(cambios.aud ?? 'aud-panel')
    .setIssuedAt()
    .setExpirationTime(cambios.exp ?? '1h')
    .sign(clave)

const pedido = (jwt?: string) =>
  new Request('https://x.local/api/admin/fichas', { headers: jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {} })

const estado = (r: unknown) => (r instanceof Response ? r.status : 200)

describe('verificarAcceso', () => {
  it('sin variables responde 503: nunca queda abierto', async () => {
    expect(estado(await verificarAcceso(pedido(await firmar(buena)), {}, jwks))).toBe(503)
    expect(estado(await verificarAcceso(pedido(await firmar(buena)), { ...ENV, ACCESS_EMAILS: ' ' }, jwks))).toBe(503)
  })
  it('sin encabezado → 401', async () => {
    expect(estado(await verificarAcceso(pedido(), ENV, jwks))).toBe(401)
  })
  it('firmado con otra clave → 401', async () => {
    expect(estado(await verificarAcceso(pedido(await firmar(otra)), ENV, jwks))).toBe(401)
  })
  it('de otra aplicación (aud) → 401', async () => {
    expect(estado(await verificarAcceso(pedido(await firmar(buena, { aud: 'otra-app' })), ENV, jwks))).toBe(401)
  })
  it('de otro equipo (iss) → 401', async () => {
    const jwt = await firmar(buena, { iss: 'https://ajeno.cloudflareaccess.com' })
    expect(estado(await verificarAcceso(pedido(jwt), ENV, jwks))).toBe(401)
  })
  it('vencido → 401', async () => {
    const jwt = await firmar(buena, { exp: Math.floor(Date.now() / 1000) - 60 })
    expect(estado(await verificarAcceso(pedido(jwt), ENV, jwks))).toBe(401)
  })
  it('email fuera de la lista → 403', async () => {
    const jwt = await firmar(buena, { email: 'intruso@ejemplo.com' })
    expect(estado(await verificarAcceso(pedido(jwt), ENV, jwks))).toBe(403)
  })
  it('válido → el email, sin importar mayúsculas', async () => {
    expect(await verificarAcceso(pedido(await firmar(buena)), ENV, jwks)).toEqual({ email: 'duena@ejemplo.com' })
    const jwt = await firmar(buena, { email: 'otro@ejemplo.com' })
    expect(await verificarAcceso(pedido(jwt), ENV, jwks)).toEqual({ email: 'otro@ejemplo.com' })
  })

  describe('POST (CSRF)', () => {
    const post = async (headers: Record<string, string>) =>
      new Request('https://x.local/api/admin/fichas/a1', {
        method: 'POST',
        body: '{"accion":"aprobar-socia","x":"="}',
        headers: { 'Cf-Access-Jwt-Assertion': await firmar(buena), ...headers }
      })
    it('formulario de otro sitio (text/plain) → 403', async () => {
      const r = await verificarAcceso(
        await post({ 'Content-Type': 'text/plain', Origin: 'https://malo.test' }),
        ENV,
        jwks
      )
      expect(estado(r)).toBe(403)
    })
    it('JSON con Origin ajeno → 403', async () => {
      const r = await verificarAcceso(
        await post({ 'Content-Type': 'application/json', Origin: 'https://malo.test' }),
        ENV,
        jwks
      )
      expect(estado(r)).toBe(403)
    })
    it('JSON sin Origin ni Sec-Fetch-Site → 403', async () => {
      expect(estado(await verificarAcceso(await post({ 'Content-Type': 'application/json' }), ENV, jwks))).toBe(403)
    })
    it('JSON desde el panel → pasa', async () => {
      const r = await verificarAcceso(
        await post({ 'Content-Type': 'application/json', Origin: 'https://x.local' }),
        ENV,
        jwks
      )
      expect(r).toEqual({ email: 'duena@ejemplo.com' })
      const r2 = await verificarAcceso(
        await post({ 'Content-Type': 'application/json; charset=utf-8', 'Sec-Fetch-Site': 'same-origin' }),
        ENV,
        jwks
      )
      expect(r2).toEqual({ email: 'duena@ejemplo.com' })
    })
  })
})
