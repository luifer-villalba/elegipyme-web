/**
 * Tarjeta de socio armada en el navegador (inicio al azar y resultados de
 * búsqueda). Repite el marcado de TarjetaSocio.astro: si cambia uno, cambia
 * el otro.
 */
export interface DatosTarjeta {
  slug: string
  nombre: string
  meta: string
  /** HTML ya escapado (puede traer <mark>). */
  descripcionHtml?: string
  whatsapp?: string
  logo?: string
  iniciales: string
  avatar: string
}

export const esc = (t: string): string =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

export function tarjetaHtml(
  x: DatosTarjeta,
  opciones: { iconoWa: string; mensaje: string; origen: string; titulo?: 'h2' | 'h3' }
): string {
  const h = opciones.titulo ?? 'h3'
  // Iniciales debajo y el logo encima: si el logo no carga, quedan las iniciales.
  const logo = x.logo
    ? `<img src="${esc(x.logo)}" alt="Logo de ${esc(x.nombre)}" width="56" height="56" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full rounded-md border border-borde bg-superficie object-contain" onerror="this.remove()">`
    : ''
  const avatar = `<span class="relative inline-flex shrink-0 items-center justify-center rounded-md font-extrabold ${esc(x.avatar)}" style="width:56px;height:56px;font-size:20px"><span aria-hidden="true">${esc(x.iniciales)}</span>${logo}</span>`
  const wa = x.whatsapp
    ? `<a href="https://wa.me/${esc(x.whatsapp)}?text=${encodeURIComponent(opciones.mensaje)}" class="boton boton-whatsapp flex-1" target="_blank" rel="noopener" data-evento="whatsapp" data-socio="${esc(x.slug)}" data-origen="${esc(opciones.origen)}">${opciones.iconoWa}<span>WhatsApp</span></a>`
    : ''
  return `<article class="tarjeta flex h-full flex-col gap-3 p-4" data-tarjeta-socio>
  <div class="flex items-start gap-3">${avatar}<div class="min-w-0"><${h} class="text-lg leading-tight font-extrabold break-words"><a href="/${esc(x.slug)}" class="hover:underline">${esc(x.nombre)}</a></${h}><p class="mt-1 text-sm text-meta">${esc(x.meta)}</p></div></div>
  ${x.descripcionHtml ? `<p class="recorte-2 text-sm text-secundario">${x.descripcionHtml}</p>` : ''}
  <div class="mt-auto flex flex-wrap gap-2 pt-1">${wa}<a href="/${esc(x.slug)}" class="boton boton-secundario flex-1">Ver ficha</a></div>
</article>`
}
