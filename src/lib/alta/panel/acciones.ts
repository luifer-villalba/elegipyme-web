/**
 * Lo que hace el panel sobre D1: listar, ver una ficha y ejecutar una acción del dueño.
 * Las Functions solo verifican el acceso y llaman a esto. Cada acción deja un evento con
 * quién la hizo; si la ficha cambió en el sitio, devuelve publicar: true para el Deploy Hook.
 */
import { type Ficha, fichaSchema } from '../../ficha/esquema'
import { calcularNivel } from '../nivel'
import type { BaseD1, Sentencia } from '../tipos'
import { ACCIONES, type Accion, type Estado, ESTADOS, MOTIVOS_CORRECCION, MOTIVOS_RECHAZO, puede } from './estados'
import { CAMPOS_EDITABLES } from './edicion'
import { slugLibre } from './slug'

export interface Resultado {
  estado: number
  cuerpo: Record<string, unknown>
  publicar?: boolean
}

export interface FilaLista {
  id: string
  estado: Estado
  slug: string | null
  nombre: string | null
  rubro: string | null
  ciudad: string | null
  socia: boolean
  verificada: boolean
  nivel: string | null
  pendiente: boolean
  creada: string
  chequeos: unknown
}

const ok = (cuerpo: Record<string, unknown> = {}, publicar = false): Resultado => ({
  estado: 200,
  cuerpo: { ok: true, ...cuerpo },
  publicar
})
const mal = (estado: number, error: string, extra: Record<string, unknown> = {}): Resultado => ({
  estado,
  cuerpo: { ok: false, error, ...extra }
})

const deZod = (issues: { path: PropertyKey[]; message: string }[]) =>
  issues.map((i) => ({ campo: i.path.map(String).join('.') || 'ficha', mensaje: i.message }))

const leerJson = (texto: string | null): unknown => {
  if (!texto) return null
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

export async function listarFichas(db: BaseD1, filtro: { estado?: Estado; pendiente?: boolean }): Promise<FilaLista[]> {
  const donde: string[] = []
  const valores: unknown[] = []
  if (filtro.estado) {
    donde.push('estado = ?')
    valores.push(filtro.estado)
  }
  if (filtro.pendiente) donde.push('publicar_pendiente = 1')
  const sql = `SELECT id, estado, slug, socia, verificada, nivel, publicar_pendiente, creada, chequeos,
      json_extract(datos, '$.nombre') AS nombre, json_extract(datos, '$.rubro') AS rubro,
      json_extract(datos, '$.ciudad') AS ciudad
    FROM fichas ${donde.length ? `WHERE ${donde.join(' AND ')}` : ''}
    ORDER BY creada DESC LIMIT 200`
  const { results } = await db
    .prepare(sql)
    .bind(...valores)
    .all<Record<string, unknown>>()
  return results.map((r) => ({
    id: String(r.id),
    estado: r.estado as Estado,
    slug: (r.slug as string | null) ?? null,
    nombre: (r.nombre as string | null) ?? null,
    rubro: (r.rubro as string | null) ?? null,
    ciudad: (r.ciudad as string | null) ?? null,
    socia: r.socia === 1,
    verificada: r.verificada === 1,
    nivel: (r.nivel as string | null) ?? null,
    pendiente: r.publicar_pendiente === 1,
    creada: String(r.creada),
    chequeos: leerJson(r.chequeos as string | null)
  }))
}

export async function obtenerFicha(db: BaseD1, id: string) {
  const f = await db
    .prepare(
      `SELECT f.id, f.estado, f.slug, f.socia, f.verificada, f.nivel, f.publicar_pendiente, f.creada,
        f.actualizada, f.chequeos, f.datos, p.datos AS privado
       FROM fichas f LEFT JOIN privados p ON p.ficha_id = f.id WHERE f.id = ?`
    )
    .bind(id)
    .first<Record<string, unknown>>()
  if (!f) return null
  const { results: eventos } = await db
    .prepare('SELECT quien, accion, detalle, cuando FROM eventos WHERE ficha_id = ? ORDER BY id')
    .bind(id)
    .all<{ quien: string; accion: string; detalle: string | null; cuando: string }>()
  return {
    id,
    estado: f.estado as Estado,
    slug: (f.slug as string | null) ?? null,
    socia: f.socia === 1,
    verificada: f.verificada === 1,
    nivel: (f.nivel as string | null) ?? null,
    pendiente: f.publicar_pendiente === 1,
    creada: String(f.creada),
    actualizada: String(f.actualizada),
    chequeos: leerJson(f.chequeos as string | null),
    datos: leerJson(f.datos as string),
    privado: leerJson(f.privado as string | null),
    eventos: eventos.map((e) => ({ ...e, detalle: leerJson(e.detalle) }))
  }
}

/** El evento se escribe solo si la sentencia anterior cambió una fila (doble toque, carreras). */
const evento = (db: BaseD1, id: string, quien: string, accion: Accion, detalle?: object): Sentencia =>
  db
    .prepare('INSERT INTO eventos (ficha_id, quien, accion, detalle) SELECT ?, ?, ?, ? WHERE changes() = 1')
    .bind(id, quien, accion, detalle ? JSON.stringify(detalle) : null)

const cambios = (r: unknown): number => {
  const x = r as { meta?: { changes?: number }; changes?: number | bigint } | undefined
  return Number(x?.meta?.changes ?? x?.changes ?? 0)
}

function leerMotivo(
  cuerpo: Record<string, unknown>,
  lista: readonly string[]
): { motivo: string; nota?: string } | string {
  const motivo = typeof cuerpo.motivo === 'string' ? cuerpo.motivo : ''
  if (!lista.includes(motivo)) return 'Elegí un motivo de la lista.'
  const nota = typeof cuerpo.nota === 'string' ? cuerpo.nota.trim().slice(0, 500) : ''
  if (motivo === 'Otro' && !nota) return 'Contá el motivo en la nota.'
  return nota ? { motivo, nota } : { motivo }
}

// Las imágenes no se editan en el panel (D-024): quedan las que subió la pyme.
function conImagenesDe(viejo: Ficha, nuevo: Ficha): Ficha {
  const r: Ficha = { ...nuevo, logo: viejo.logo, portada: viejo.portada, fotos: viejo.fotos }
  if (r.detras) r.detras = { ...r.detras, foto: viejo.detras?.foto }
  for (const k of ['logo', 'portada', 'fotos'] as const) if (r[k] === undefined) delete r[k]
  if (r.detras && r.detras.foto === undefined) delete r.detras.foto
  return r
}

export async function ejecutarAccion(
  db: BaseD1,
  id: string,
  accionPedida: string,
  cuerpoCrudo: unknown,
  email: string
): Promise<Resultado> {
  if (!(ACCIONES as readonly string[]).includes(accionPedida)) return mal(400, 'Esa acción no existe.')
  const accion = accionPedida as Accion
  const cuerpo = (cuerpoCrudo && typeof cuerpoCrudo === 'object' ? cuerpoCrudo : {}) as Record<string, unknown>

  const f = await db
    .prepare('SELECT estado, slug, datos FROM fichas WHERE id = ?')
    .bind(id)
    .first<{ estado: Estado; slug: string | null; datos: string }>()
  if (!f || !ESTADOS.includes(f.estado)) return mal(404, 'No encontramos esa ficha.')
  if (!puede(f.estado, accion)) return mal(409, 'La ficha ya cambió. Recargá para ver cómo quedó.')
  const publicada = f.estado === 'aprobada'

  switch (accion) {
    case 'aprobar':
    case 'aprobar-socia': {
      const ficha = fichaSchema.safeParse(leerJson(f.datos))
      if (!ficha.success)
        return mal(422, 'La ficha tiene datos que no se pueden publicar.', { errores: deZod(ficha.error.issues) })
      let slug = f.slug
      if (!slug) {
        const { results } = await db.prepare('SELECT slug FROM fichas WHERE slug IS NOT NULL').all<{ slug: string }>()
        try {
          slug = slugLibre(ficha.data.nombre, ficha.data.ciudad, new Set(results.map((r) => r.slug)))
        } catch (e) {
          return mal(422, (e as Error).message, { errores: [{ campo: 'nombre', mensaje: (e as Error).message }] })
        }
      }
      try {
        const [r] = await db.batch([
          db
            .prepare(
              `UPDATE fichas SET estado = 'aprobada', slug = ?, socia = ?, publicar_pendiente = 1,
                actualizada = datetime('now') WHERE id = ? AND estado = ?`
            )
            .bind(slug, accion === 'aprobar-socia' ? 1 : 0, id, f.estado),
          evento(db, id, email, accion, { slug })
        ])
        if (cambios(r) !== 1) return mal(409, 'La ficha ya cambió. Recargá para ver cómo quedó.')
      } catch (e) {
        // Otra ficha tomó el mismo slug en el mismo instante (UNIQUE). Cualquier otra cosa es una falla de D1.
        if (String(e).includes('UNIQUE')) return mal(409, 'No se pudo aprobar en este momento. Probá de nuevo.')
        console.error('aprobar: falló D1')
        return mal(500, 'No se pudo guardar. Probá de nuevo en un rato.')
      }
      return ok({ slug }, true)
    }

    case 'correccion':
    case 'rechazar': {
      const m = leerMotivo(cuerpo, accion === 'correccion' ? MOTIVOS_CORRECCION : MOTIVOS_RECHAZO)
      if (typeof m === 'string') return mal(400, m)
      const [r] = await db.batch([
        db
          .prepare(
            `UPDATE fichas SET estado = ?, publicar_pendiente = CASE WHEN ? THEN 1 ELSE publicar_pendiente END,
              actualizada = datetime('now') WHERE id = ? AND estado = ?`
          )
          .bind(accion === 'correccion' ? 'correccion' : 'rechazada', publicada ? 1 : 0, id, f.estado),
        evento(db, id, email, accion, m)
      ])
      if (cambios(r) !== 1) return mal(409, 'La ficha ya cambió. Recargá para ver cómo quedó.')
      return ok({}, publicada)
    }

    case 'verificar':
    case 'quitar-verificada': {
      await db.batch([
        db
          .prepare(
            `UPDATE fichas SET verificada = ?, publicar_pendiente = CASE WHEN estado = 'aprobada' THEN 1
              ELSE publicar_pendiente END, actualizada = datetime('now') WHERE id = ?`
          )
          .bind(accion === 'verificar' ? 1 : 0, id),
        evento(db, id, email, accion)
      ])
      return ok({}, publicada)
    }

    case 'editar': {
      const viejo = fichaSchema.safeParse(leerJson(f.datos))
      const crudo = cuerpo.datos && typeof cuerpo.datos === 'object' ? cuerpo.datos : null
      if (!crudo) return mal(400, 'Faltan los datos de la ficha.')
      const base = viejo.success ? viejo.data : (leerJson(f.datos) as Ficha)
      const nuevo = fichaSchema.safeParse(conImagenesDe(base, soloEditables(base, crudo as Record<string, unknown>)))
      if (!nuevo.success) return mal(422, 'Hay datos que no se pueden guardar.', { errores: deZod(nuevo.error.issues) })
      const antes = (base ?? {}) as Record<string, unknown>
      const despues = nuevo.data as Record<string, unknown>
      const campos = [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter(
        (k) => JSON.stringify(antes[k]) !== JSON.stringify(despues[k])
      )
      if (campos.length === 0) return ok({ campos })
      await db.batch([
        db
          .prepare(
            `UPDATE fichas SET datos = ?, nivel = ?, publicar_pendiente = CASE WHEN estado = 'aprobada' THEN 1
              ELSE publicar_pendiente END, actualizada = datetime('now') WHERE id = ?`
          )
          .bind(JSON.stringify(nuevo.data), calcularNivel(nuevo.data), id),
        evento(db, id, email, accion, { campos })
      ])
      return ok({ campos }, publicada)
    }
  }
}

/**
 * La edición del panel (D-024) solo cambia los campos de su formulario: el resto de la ficha
 * (WhatsApp, rubro, imágenes, horario…) queda como lo mandó la pyme, aunque el pedido traiga otra cosa.
 */
function soloEditables(base: Ficha, crudo: Record<string, unknown>): Ficha {
  const r: Record<string, unknown> = { ...base }
  for (const { clave } of CAMPOS_EDITABLES) {
    if (crudo[clave] === undefined || crudo[clave] === null) delete r[clave]
    else r[clave] = crudo[clave]
  }
  return r as Ficha
}
