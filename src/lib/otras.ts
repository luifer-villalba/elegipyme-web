/** "Otras pymes de {rubro}" al pie de la ficha. Sin imports de Astro: se prueba solo. */
interface Basico {
  slug: string
  nombre: string
  rubro: string
  ciudad?: string
  muestra: boolean
}

/**
 * Hasta `cantidad` socios del mismo rubro, sin la propia ficha: primero los de
 * su ciudad y después el resto, cada grupo por nombre. Las fichas de muestra
 * solo aparecen junto a otra de muestra.
 */
export function otrasDelRubro<T extends Basico>(socio: Basico, socios: T[], cantidad = 4): T[] {
  const candidatas = socios.filter(
    (s) => s.rubro === socio.rubro && s.slug !== socio.slug && (socio.muestra || !s.muestra)
  )
  const porNombre = (a: T, b: T) => a.nombre.localeCompare(b.nombre, 'es')
  const misma = candidatas.filter((s) => socio.ciudad && s.ciudad === socio.ciudad).sort(porNombre)
  const resto = candidatas.filter((s) => !(socio.ciudad && s.ciudad === socio.ciudad)).sort(porNombre)
  return [...misma, ...resto].slice(0, cantidad)
}
