/**
 * Carga única del buscador (Orama + sinónimos + índice). La usan /buscar y
 * las sugerencias de los otros cuadros; se baja una sola vez por página.
 */
import type { DocBusqueda } from '../lib/busqueda/campos'
import type { Motor } from '../lib/busqueda/motor'

export interface MotorCargado {
  motor: Motor
  resaltar: typeof import('../lib/busqueda/motor').resaltar
}

let cargando: Promise<MotorCargado> | undefined

export function cargarMotor(): Promise<MotorCargado> {
  cargando ??= (async () => {
    const [{ crearMotor, resaltar }, sinonimos, respuesta] = await Promise.all([
      import('../lib/busqueda/motor'),
      import('../data/sinonimos.json'),
      fetch('/indice-busqueda.json')
    ])
    if (!respuesta.ok) throw new Error(`No se pudo cargar el índice (${respuesta.status})`)
    const docs = (await respuesta.json()) as DocBusqueda[]
    return { motor: crearMotor(docs, sinonimos.default), resaltar }
  })()
  // Si falla, que el próximo intento vuelva a probar.
  cargando.catch(() => {
    cargando = undefined
  })
  return cargando
}
