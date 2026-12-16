/**
 * Lee las fichas de ejemplo (src/data/fichas-ejemplo.json) y las arma para
 * las páginas. Paso intermedio: la tarea 5 la reemplaza por
 * src/lib/ficha/cargar.ts, que lee las fichas aprobadas de D1.
 */
import fichas from '../data/fichas-ejemplo.json'
import { type FichaGuardada, fichaGuardadaSchema } from './ficha/esquema'
import { aVista, type Socio } from './ficha/vista'

/** Se arma una sola vez por build, aunque lo pidan varias páginas. */
let cache: Promise<{ socios: Socio[]; fuente: 'ejemplo' }> | undefined

export function cargarSocios(): Promise<{ socios: Socio[]; fuente: 'ejemplo' }> {
  cache ??= Promise.resolve().then(() => {
    const anio = new Date().getFullYear()
    const socios = (fichas as unknown[]).map((f) => aVista(fichaGuardadaSchema.parse(f) as FichaGuardada, anio))
    if (socios.length === 0) throw new Error('No hay ninguna ficha para publicar.')
    return { socios, fuente: 'ejemplo' as const }
  })
  return cache
}
