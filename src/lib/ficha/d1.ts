/**
 * Consulta a D1 por la API REST de Cloudflare, solo desde el build.
 * El token es de solo lectura: el build no puede cambiar nada en la base.
 */
import { CF_ACCOUNT_ID, D1_DATABASE_ID, D1_TOKEN_LECTURA } from '../../config'

export type ConfigD1 = { cuenta: string; base: string; token: string }

/** Lo que lee el build: solo fichas aprobadas y nunca la tabla privados. */
export const SQL_PUBLICADAS =
  "SELECT id, slug, socia, verificada, nivel, datos FROM fichas WHERE estado = 'aprobada' ORDER BY slug"

type Variables = { CF_ACCOUNT_ID?: string; D1_DATABASE_ID?: string; D1_TOKEN_LECTURA?: string }

/** Las tres variables o ninguna. A medias frena el build: es un error de configuración, no un plan B. */
export function configD1(v: Variables = { CF_ACCOUNT_ID, D1_DATABASE_ID, D1_TOKEN_LECTURA }): ConfigD1 | undefined {
  const nombres = ['CF_ACCOUNT_ID', 'D1_DATABASE_ID', 'D1_TOKEN_LECTURA'] as const
  const faltan = nombres.filter((n) => !v[n])
  if (faltan.length === nombres.length) return undefined
  if (faltan.length > 0)
    throw new Error(`D1 está configurado a medias: faltan ${faltan.join(', ')}. Cargá las tres o ninguna.`)
  return { cuenta: v.CF_ACCOUNT_ID as string, base: v.D1_DATABASE_ID as string, token: v.D1_TOKEN_LECTURA as string }
}

interface RespuestaD1<T> {
  success?: boolean
  errors?: { message: string }[]
  result?: { results: T[] }[]
}

export async function consultarD1<T>(
  sql: string,
  params: unknown[] = [],
  cfg: ConfigD1 | undefined = configD1(),
  f: typeof fetch = fetch
): Promise<T[]> {
  if (!cfg) throw new Error('D1 no está configurado (CF_ACCOUNT_ID, D1_DATABASE_ID, D1_TOKEN_LECTURA).')
  const url = `https://api.cloudflare.com/client/v4/accounts/${cfg.cuenta}/d1/database/${cfg.base}/query`
  const respuesta = await f(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql, params }),
    // Si D1 se cuelga, que el build falle en 30 s y no al límite de Pages.
    signal: AbortSignal.timeout(30_000)
  })
  if (!respuesta.ok) throw new Error(`D1 contestó ${respuesta.status} ${respuesta.statusText}.`)
  const json = (await respuesta.json()) as RespuestaD1<T>
  if (json.success !== true || (json.errors?.length ?? 0) > 0) {
    throw new Error(`D1 contestó con un error: ${json.errors?.[0]?.message ?? 'sin detalle'}.`)
  }
  return json.result?.[0]?.results ?? []
}
