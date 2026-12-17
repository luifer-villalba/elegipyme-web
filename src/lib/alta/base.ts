/** Lo que el alta lee y escribe en D1. Los datos privados van solo a la tabla privados. */
import type { Ficha, Privado } from '../ficha/esquema'
import { normalizar } from '../texto'
import type { Candidata, Chequeos, CruceSocia } from './chequeos'
import type { Nivel } from './nivel'
import type { BaseD1 } from './tipos'

/** Envíos desde ese hash de IP a partir de `desde` ('YYYY-MM-DD HH:MM:SS', UTC, como datetime('now')). */
export async function contarEnvios(db: BaseD1, ip: string, desde: string): Promise<number> {
  const fila = await db
    .prepare('SELECT count(*) AS n FROM envios WHERE ip = ? AND cuando >= ?')
    .bind(ip, desde)
    .first<{ n: number }>()
  return fila?.n ?? 0
}

export async function registrarEnvio(db: BaseD1, ip: string): Promise<void> {
  await db.prepare('INSERT INTO envios (ip) VALUES (?)').bind(ip).run()
}

/**
 * Todas las fichas no rechazadas, con su WhatsApp y su RUC, para buscar duplicados.
 * El directorio es chico (cientos), así que se comparan todas. No trae otros datos privados.
 */
export async function buscarCandidatas(db: BaseD1): Promise<Candidata[]> {
  const { results } = await db
    .prepare(
      `SELECT f.id AS id,
              json_extract(f.datos, '$.nombre') AS nombre,
              json_extract(f.datos, '$.whatsapp.whatsapp') AS whatsapp,
              json_extract(p.datos, '$.ruc') AS ruc
       FROM fichas f LEFT JOIN privados p ON p.ficha_id = f.id
       WHERE f.estado <> 'rechazada'`
    )
    .all<{ id: string; nombre: string | null; whatsapp: string | null; ruc: string | null }>()
  return results.map((r) => ({
    id: r.id,
    nombre: r.nombre ?? '',
    ...(r.whatsapp ? { whatsapp: r.whatsapp } : {}),
    ...(r.ruc ? { ruc: r.ruc } : {})
  }))
}

/** Cruza "soy socia" con el padrón. Si el padrón no está cargado, queda para revisar a mano. */
export async function cruzarPadron(
  db: BaseD1,
  p: Pick<Privado, 'esSocia' | 'ruc' | 'razonSocial'>,
  nombre: string
): Promise<CruceSocia> {
  if (p.esSocia !== 'si') return null
  const total = await db.prepare('SELECT count(*) AS n FROM padron').first<{ n: number }>()
  if (!total?.n) return 'revisar'
  const fila = await db
    .prepare('SELECT 1 AS si FROM padron WHERE (? IS NOT NULL AND ruc = ?) OR nombre IN (?, ?) LIMIT 1')
    .bind(p.ruc ?? null, p.ruc ?? null, normalizar(nombre), normalizar(p.razonSocial ?? nombre))
    .first<{ si: number }>()
  return fila ? 'coincide' : 'no-coincide'
}

/** Ficha, privados y el evento de llegada, todo junto o nada. */
export async function guardarSolicitud(
  db: BaseD1,
  s: { id: string; ficha: Ficha; privado: Privado; nivel: Nivel | null; chequeos: Chequeos }
): Promise<void> {
  await db.batch([
    db
      .prepare('INSERT INTO fichas (id, nivel, datos, chequeos) VALUES (?, ?, ?, ?)')
      .bind(s.id, s.nivel, JSON.stringify(s.ficha), JSON.stringify(s.chequeos)),
    db.prepare('INSERT INTO privados (ficha_id, datos) VALUES (?, ?)').bind(s.id, JSON.stringify(s.privado)),
    db.prepare('INSERT INTO eventos (ficha_id, quien, accion) VALUES (?, ?, ?)').bind(s.id, 'formulario', 'recibida')
  ])
}
