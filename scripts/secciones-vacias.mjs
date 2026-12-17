// Secciones de la ficha con título y nada más. La usan validate-build.mjs y las pruebas.
//
// Se mira cada <section aria-labelledby="id"> hasta su propio </section> (con
// secciones adentro contadas). Después del elemento con ese id tiene que haber
// algo: texto (un link o botón con texto cuenta por su texto), una imagen o una
// tabla. Un ícono svg solo, comentarios, espacios o &nbsp; no cuentan.
// Una sección con `hidden` no se ve sin JS (la llena una isla): no se mira.

const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Posición del </section> que cierra la sección que arranca en `desde`. */
function cierre(html, desde) {
  let nivel = 1
  const re = /<(\/?)section\b/gi
  re.lastIndex = desde
  for (let m = re.exec(html); m; m = re.exec(html)) {
    nivel += m[1] ? -1 : 1
    if (nivel === 0) return m.index
  }
  return html.length
}

function tieneContenido(t) {
  const limpio = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
  if (/<(img|table)\b/i.test(limpio)) return true
  return (
    limpio
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;|&#160;|\u00A0/g, ' ')
      .trim() !== ''
  )
}

/**
 * Los ids de las secciones vacías, en el orden en que aparecen.
 * @param {string} html
 * @returns {string[]}
 */
export function seccionesVacias(html) {
  const vacias = []
  for (const m of html.matchAll(/<section\b[^>]*\saria-labelledby="([^"]+)"[^>]*>/gi)) {
    const id = m[1]
    if (/\shidden(?=[\s=>])/i.test(m[0])) continue
    const inicio = m.index + m[0].length
    const cuerpo = html.slice(inicio, cierre(html, inicio))
    const titulo = cuerpo.match(new RegExp(`<(\\w+)\\b[^>]*\\sid="${escapar(id)}"[^>]*>[\\s\\S]*?</\\1>`))
    const despues = titulo ? cuerpo.slice(titulo.index + titulo[0].length) : cuerpo
    if (!tieneContenido(despues)) vacias.push(id)
  }
  return vacias
}
