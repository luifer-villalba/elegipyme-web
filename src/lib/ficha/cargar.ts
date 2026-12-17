/**
 * Las fichas que publica el build: las aprobadas de D1 o, si D1 no está
 * configurado, las de ejemplo (src/data/fichas-ejemplo.json).
 *
 * Si D1 está configurado y falla, el build falla. Las fichas de ejemplo nunca
 * son un plan B: publicar datos congelados sin que nadie se entere es peor que
 * un build rojo (el sitio anterior sigue publicado). Por eso, en producción
 * (rama main) sin D1 también falla, salvo PERMITIR_EJEMPLO=1.
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { EN_PRODUCCION, PERMITIR_EJEMPLO, SLUGS_RESERVADOS } from '../../config'
import { type ConfigD1, configD1, consultarD1, SQL_PUBLICADAS } from './d1'
import { type FichaGuardada, fichaGuardadaSchema } from './esquema'

// Desde la raíz del proyecto: en el build, import.meta.url apunta a dist/.
const EJEMPLO = resolve(process.cwd(), 'src/data/fichas-ejemplo.json')

interface FilaD1 {
  id: string
  slug: string
  socia: number
  verificada: number
  nivel: string | null
  datos: string
}

export interface Fichas {
  fichas: FichaGuardada[]
  fuente: 'd1' | 'ejemplo'
}

interface Opciones {
  /** null: sin D1 aunque haya variables (pruebas). undefined: lo que diga la configuración. */
  cfg?: ConfigD1 | null
  f?: typeof fetch
  /** true: sin D1 el build falla. Por defecto, producción sin PERMITIR_EJEMPLO. */
  produccion?: boolean
  ejemplo?: string
}

function validar(crudas: unknown[]): FichaGuardada[] {
  const reservados: readonly string[] = SLUGS_RESERVADOS
  const vistos = new Set<string>()
  const fichas = crudas.map((cruda) => {
    const r = fichaGuardadaSchema.safeParse(cruda)
    const slug = (cruda as { slug?: string }).slug ?? '(sin slug)'
    if (!r.success) {
      const issue = r.error.issues[0]
      throw new Error(`La ficha "${slug}" no es válida: ${issue.path.join('.')} ${issue.message}`)
    }
    if (vistos.has(r.data.slug)) throw new Error(`Hay dos fichas con el slug "${r.data.slug}".`)
    if (reservados.includes(r.data.slug)) throw new Error(`La ficha "${r.data.slug}" usa un slug reservado.`)
    vistos.add(r.data.slug)
    return r.data
  })
  if (fichas.length === 0) throw new Error('No hay ninguna ficha aprobada para publicar.')
  return fichas
}

async function leer({
  cfg,
  f = fetch,
  ejemplo = EJEMPLO,
  produccion = EN_PRODUCCION && !PERMITIR_EJEMPLO
}: Opciones): Promise<Fichas> {
  const config = cfg === undefined ? configD1() : (cfg ?? undefined)
  if (!config && produccion) {
    throw new Error(
      'Build de producción sin D1: no se publican las fichas de ejemplo. Cargá CF_ACCOUNT_ID, D1_DATABASE_ID y D1_TOKEN_LECTURA (docs/cloudflare-alta.md), o PERMITIR_EJEMPLO=1 si es a propósito.'
    )
  }
  if (!config) return { fichas: validar(JSON.parse(await readFile(ejemplo, 'utf8'))), fuente: 'ejemplo' }
  const filas = await consultarD1<FilaD1>(SQL_PUBLICADAS, [], config, f)
  const crudas = filas.map((fila) => {
    let datos: unknown
    try {
      datos = JSON.parse(fila.datos)
    } catch {
      throw new Error(`La ficha "${fila.slug}" tiene datos que no son JSON.`)
    }
    return { ...fila, socia: fila.socia === 1, verificada: fila.verificada === 1, datos }
  })
  return { fichas: validar(crudas), fuente: 'd1' }
}

let cache: Promise<Fichas> | undefined

/** Con opciones se lee de nuevo (pruebas); sin opciones, una sola vez por build. */
export function cargarFichas(opciones?: Opciones): Promise<Fichas> {
  if (opciones) return leer(opciones)
  cache ??= leer({})
  return cache
}
