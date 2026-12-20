/** Piezas de la cabecera de la ficha estilo A (D-056). Sin imports de Astro: se prueban solas. */

/** Con más de 24 caracteres el nombre baja de tamaño (`h1-largo`), así no pasa de 3 líneas. */
export function claseNombre(nombre: string): string {
  return nombre.length > 24 ? 'h1 h1-largo' : 'h1'
}

/** Un producto más largo que esto no entra en la cinta: se lee mal corriendo. */
const LARGO_MAXIMO = 28
const PRODUCTOS_MAXIMO = 6

/**
 * Palabras de la cinta de la ficha: lo que ofrece (corto), la ciudad, el rubro y
 * "Escribile por WhatsApp" (solo si tiene). Lo que falta no entra; la cinta sale sola con 4 o más.
 * La cinta es aria-hidden: todo lo que dice tiene que estar también en otra parte de la ficha.
 */
export function itemsCintaFicha(d: {
  servicios: string[]
  ciudad?: string
  rubro: string
  whatsapp?: boolean
}): string[] {
  const productos = d.servicios.filter((p) => p.length <= LARGO_MAXIMO).slice(0, PRODUCTOS_MAXIMO)
  return [...productos, ...(d.ciudad ? [d.ciudad] : []), d.rubro, ...(d.whatsapp ? ['Escribile por WhatsApp'] : [])]
}
