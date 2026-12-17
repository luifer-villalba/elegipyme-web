/**
 * El mensaje de WhatsApp que arma el panel al tocar "Escribirle". Lo manda el dueño desde su
 * teléfono: el panel solo abre wa.me con el texto listo para que lo revise.
 * Sin imports de Node ni de config: lo usa la isla (el nombre y la URL del sitio llegan por data-*).
 */
export interface Sitio {
  nombre: string
  url: string
}

export interface DatosMensaje {
  contacto?: string
  negocio: string
  estado: 'recibida' | 'correccion' | 'aprobada' | 'rechazada'
  slug?: string | null
  motivo?: string
  nota?: string
  /** Aprobada pero el sitio todavía no se publicó: el link aún da 404. */
  pendiente?: boolean
}

const primerNombre = (n?: string) => n?.trim().split(/\s+/)[0]

export function mensajeParaPyme(d: DatosMensaje, sitio: Sitio): string {
  const hola = primerNombre(d.contacto) ? `Hola, ${primerNombre(d.contacto)}.` : 'Hola.'
  const quien = `Te escribo de ${sitio.nombre} por la ficha de ${d.negocio}.`
  const base = sitio.url.replace(/\/+$/, '')
  switch (d.estado) {
    case 'correccion':
    case 'rechazada': {
      const motivo = d.motivo && d.motivo !== 'Otro' ? `${d.motivo.replace(/\.$/, '')}.` : ''
      const que = [motivo, d.nota].filter(Boolean).join(' ')
      const intro = d.estado === 'correccion' ? 'Antes de publicarla hay que corregir algo:' : 'No la vamos a publicar:'
      return [hola, quien, que ? `${intro} ${que}` : ''].filter(Boolean).join(' ')
    }
    case 'aprobada':
      if (!d.slug) return `${hola} ${quien} Ya está aprobada.`
      return d.pendiente
        ? `${hola} ${quien} Ya está aprobada. En unos minutos sale en ${base}/${d.slug}`
        : `${hola} ${quien} Ya está publicada: ${base}/${d.slug}`
    default:
      return `${hola} ${quien}`
  }
}

/** wa.me con el texto codificado entero. */
export const linkEscribirle = (numero: string, mensaje: string): string =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
