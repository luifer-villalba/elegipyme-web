/**
 * Tarjeta de socio armada en el navegador (inicio al azar y resultados de
 * búsqueda). Repite el marcado de TarjetaSocio.astro y Sello.astro: si cambia
 * uno, cambia el otro (tests/tarjeta.test.ts compara los dos).
 */
export interface DatosTarjeta {
  slug: string
  nombre: string
  meta: string
  /** Frase (o descripción) en HTML ya escapado (puede traer <mark>). */
  fraseHtml?: string
  whatsapp?: string
  logo?: string
  iniciales: string
  avatar: string
  /** Socia de Asomipymes: lleva el sello chico. */
  socia?: boolean
}

export const esc = (t: string): string =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

/** Lo que dice la tarjeta debajo del nombre: la frase y, si no hay, la descripción. */
export function textoTarjeta(s: { especialidad?: string; descripcion?: string }): string | undefined {
  return s.especialidad || s.descripcion || undefined
}

/** Igual que Sello.astro. */
const SELLO =
  '<span class="inline-flex items-center rounded-sm border-2 border-marca bg-superficie px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-sello">Socio Asomipymes</span>'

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
  const frase = x.fraseHtml ? `<p class="recorte-2 mt-1 text-sm text-secundario">${x.fraseHtml}</p>` : ''
  const meta = x.meta ? `<p class="text-sm text-meta">${esc(x.meta)}</p>` : ''
  const sello = x.socia ? SELLO : ''
  const wa = x.whatsapp
    ? `<a href="https://wa.me/${esc(x.whatsapp)}?text=${encodeURIComponent(opciones.mensaje)}" class="boton boton-whatsapp flex-1" target="_blank" rel="noopener" data-evento="whatsapp" data-socio="${esc(x.slug)}" data-origen="${esc(opciones.origen)}">${opciones.iconoWa}<span>WhatsApp</span></a>`
    : ''
  return `<article class="tarjeta flex h-full flex-col gap-3 p-4" data-tarjeta-socio>
  <div class="flex items-start gap-3">${avatar}<div class="min-w-0"><${h} class="text-lg leading-tight font-extrabold break-words"><a href="/${esc(x.slug)}" class="hover:underline">${esc(x.nombre)}</a></${h}>${frase}</div></div>
  ${meta || sello ? `<div class="flex flex-wrap items-center gap-x-3 gap-y-2">${meta}${sello}</div>` : ''}
  <div class="mt-auto flex flex-wrap gap-2 pt-1">${wa}<a href="/${esc(x.slug)}" class="boton boton-secundario flex-1">Ver ficha</a></div>
</article>`
}
