/**
 * Publicar = llamar al Deploy Hook de Cloudflare Pages para que el sitio se vuelva a armar con
 * lo aprobado. Si el hook no responde bien, las fichas quedan "pendientes de publicar" y el
 * panel muestra "Publicar ahora". Nunca deja la aprobación a medias: aprobar ya quedó en D1.
 *
 * Picos de altas (EP-082, D-040): cada llamada arma el sitio entero. Si hubo una publicación hace
 * menos de MINUTOS_ENTRE_PUBLICACIONES, lo automático (aprobar) no llama: las fichas esperan y el
 * botón "Publicar ahora" del panel (forzar) las publica todas juntas.
 */
import type { BaseD1 } from '../tipos'

export const NO_SE_PUDO = 'No se pudo publicar. Tocá Publicar ahora.'
export const MINUTOS_ENTRE_PUBLICACIONES = 10
const ESPERA_MS = 10_000

type Traer = (url: string, init?: RequestInit) => Promise<Response>

export async function publicar(
  db: BaseD1,
  hookUrl: string | undefined,
  traer: Traer = fetch,
  esperaMs = ESPERA_MS,
  opciones: { forzar?: boolean } = {}
): Promise<{ ok: true; enEspera?: true } | { ok: false; mensaje: string }> {
  // D1 acepta hasta 100 valores por sentencia: si hubiera más, el próximo Publicar ahora limpia el resto.
  // Se anotan antes de llamar: una que quede pendiente mientras tanto espera a la próxima.
  const { results } = await db
    .prepare('SELECT id FROM fichas WHERE publicar_pendiente = 1 LIMIT 90')
    .all<{ id: string }>()
  if (results.length === 0) return { ok: true }
  if (!hookUrl?.trim()) return { ok: false, mensaje: 'Falta configurar la publicación (DEPLOY_HOOK_URL).' }
  if (!opciones.forzar) {
    const reciente = await db
      .prepare("SELECT 1 AS hay FROM eventos WHERE accion = 'publicada' AND cuando > datetime('now', ?) LIMIT 1")
      .bind(`-${MINUTOS_ENTRE_PUBLICACIONES} minutes`)
      .first<{ hay: number }>()
    if (reciente) return { ok: true, enEspera: true }
  }

  const corte = new AbortController()
  const reloj = setTimeout(() => corte.abort(), esperaMs)
  try {
    const r = await traer(hookUrl.trim(), { method: 'POST', signal: corte.signal })
    if (!r.ok) return { ok: false, mensaje: NO_SE_PUDO }
  } catch {
    return { ok: false, mensaje: NO_SE_PUDO }
  } finally {
    clearTimeout(reloj)
  }
  const ids = results.map((f) => f.id)
  const lugares = ids.map(() => '?').join(', ')
  await db.batch([
    db
      .prepare(
        `INSERT INTO eventos (ficha_id, quien, accion) SELECT id, 'panel', 'publicada' FROM fichas WHERE id IN (${lugares})`
      )
      .bind(...ids),
    db.prepare(`UPDATE fichas SET publicar_pendiente = 0 WHERE id IN (${lugares})`).bind(...ids)
  ])
  return { ok: true }
}
