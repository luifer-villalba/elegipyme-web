/**
 * Tarjeta de pyme (estilo A, D-056): la arma esta función, en el navegador (inicio al azar,
 * resultados de búsqueda y vista previa del alta) y en el build (TarjetaSocio.astro la usa
 * con set:html). Una sola fuente: las dos salen iguales (tests/tarjeta.test.ts).
 * Lo que la tarjeta muestra lo decide contenidoTarjeta (src/lib/tarjeta.ts).
 */
import { ICONOS } from '../components/iconos'
import { RUBROS } from '../data/rubros'
import { cortarTermino } from '../lib/analitica'
import type { ContenidoTarjeta, IconoLinea } from '../lib/tarjeta'

export interface DatosTarjeta {
  slug: string
  nombre: string
  /** Slug del rubro: le da el color a la tarjeta (.rubro-<slug>, cssRubros). Vacío: terracota de acción. */
  rubro: string
  rubroNombre: string
  contenido: ContenidoTarjeta
  /** Solo el buscador: el texto donde está lo buscado, en HTML ya escapado (con <mark>). Va en lugar de frase y descripción. */
  textoHtml?: string
  /** Foto de portada de la ficha: va en la franja de arriba. */
  portada?: string
  whatsapp?: string
  logo?: string
  iniciales: string
  avatar: string
  /** Socia de Asomipymes: lleva el sello chico. */
  socia?: boolean
}

export const esc = (t: string): string =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

type Resaltar = (texto: string, terminos: string[]) => { texto: string; marcado: boolean }[]

/**
 * Texto de la tarjeta en los resultados: entre frase, descripción y servicios,
 * el primero donde está lo que buscaste (con <mark>), para que se vea por qué
 * salió. Si ninguno coincide, el primero que haya. HTML ya escapado.
 */
export function fraseBusquedaHtml(
  d: { especialidad?: string; descripcion?: string; servicios?: string },
  terminos: string[],
  resaltar: Resaltar
): string | undefined {
  const candidatos = [d.especialidad, d.descripcion, d.servicios].filter((t): t is string => Boolean(t))
  if (candidatos.length === 0) return undefined
  const tramos = candidatos.map((t) => resaltar(t, terminos))
  const elegido = tramos.find((p) => p.some((x) => x.marcado)) ?? tramos[0]
  return elegido.map((t) => (t.marcado ? `<mark>${esc(t.texto)}</mark>` : esc(t.texto))).join('')
}

/** Ícono de trazo, igual que Icono.astro. `paths` es SVG de confianza (ICONOS o rubros.ts). */
export const svg = (paths: string, tamano: number, clase: string): string =>
  `<svg class="${clase}" width="${tamano}" height="${tamano}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`

/** Igual que Sello.astro. */
const SELLO =
  '<span class="inline-flex items-center rounded-sm border-2 border-marca bg-blanco px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-sello">Socio Asomipymes</span>'

const ICONO_LINEA: Record<IconoLinea, string> = {
  mapa: ICONOS.mapa,
  envio: ICONOS.envio,
  abierto: ICONOS.abierto,
  factura: ICONOS.factura,
  calendario: ICONOS.calendario
}

/** Lado del logo montado: 62 px de logo más el borde de 3 px de cada lado = 68 px. */
const LOGO = 62

export function tarjetaHtml(
  x: DatosTarjeta,
  opciones: {
    /** Ícono de WhatsApp ya armado; si viene vacío, se arma con ICONOS. */
    iconoWa?: string
    mensaje: string
    origen: string
    titulo?: 'h2' | 'h3'
    /** Lo que buscó la persona (EP-064): viaja con los clics a WhatsApp y a la ficha. */
    termino?: string
  }
): string {
  const h = opciones.titulo ?? 'h3'
  const c = x.contenido
  const termino = opciones.termino ? ` data-termino="${esc(cortarTermino(opciones.termino))}"` : ''
  const eventoFicha = termino
    ? ` data-evento="ficha" data-socio="${esc(x.slug)}" data-origen="${esc(opciones.origen)}"${termino}`
    : ''

  const portada = x.portada
    ? `<img src="${esc(x.portada)}" alt="" width="400" height="84" loading="lazy" decoding="async" class="tarjeta-portada">`
    : ''
  // Sin rubro (la vista previa antes de elegirlo), la franja va sola, sin etiqueta.
  const icono = RUBROS.find((r) => r.slug === x.rubro)?.icono ?? ICONOS.tienda
  const etiqueta = x.rubroNombre
    ? `<span class="tarjeta-rubro">${svg(icono, 16, 'shrink-0')}<span>${esc(x.rubroNombre)}</span></span>`
    : ''
  const franja = `<div class="tarjeta-franja">${portada}${etiqueta}</div>`

  // Iniciales debajo y el logo encima: si el logo no carga, quedan las iniciales.
  const logo = x.logo
    ? `<img src="${esc(x.logo)}" alt="Logo de ${esc(x.nombre)}" width="${LOGO}" height="${LOGO}" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full bg-blanco object-contain" onerror="this.remove()">`
    : ''
  const avatar = `<span class="logo-montado tarjeta-logo"><span class="relative inline-flex shrink-0 items-center justify-center font-extrabold ${esc(x.avatar)}" style="width:${LOGO}px;height:${LOGO}px;font-size:${Math.round(LOGO * 0.36)}px"><span aria-hidden="true">${esc(x.iniciales)}</span>${logo}</span></span>`

  const nombre = `<${h} class="font-display text-lg leading-tight font-extrabold break-words"><a href="/${esc(x.slug)}" class="tarjeta-enlace"${eventoFicha}>${esc(x.nombre)}</a></${h}>`

  const textos =
    x.textoHtml !== undefined
      ? x.textoHtml
        ? `<p class="recorte-3 text-sm text-secundario">${x.textoHtml}</p>`
        : ''
      : (c.frase ? `<p class="recorte-2 text-sm font-semibold">${esc(c.frase)}</p>` : '') +
        (c.descripcion ? `<p class="recorte-3 text-sm text-secundario">${esc(c.descripcion)}</p>` : '')

  const chips =
    c.productos.length > 0
      ? `<ul class="flex flex-wrap gap-1.5" aria-label="Productos y servicios">${c.productos.map((p) => `<li class="chip-producto">${esc(p)}</li>`).join('')}${c.masProductos > 0 ? `<li class="chip-producto chip-producto-mas">+${c.masProductos}</li>` : ''}</ul>`
      : ''

  const lineas =
    c.lineas.length > 0
      ? `<ul class="grid gap-1 text-sm text-meta">${c.lineas
          .map((l) => {
            const icono = svg(ICONO_LINEA[l.icono], 16, 'shrink-0 text-accion-texto')
            if (l.icono === 'abierto')
              return `<li class="flex items-center gap-2" hidden data-ahora data-horarios="${esc(JSON.stringify(c.horarios ?? {}))}">${icono}<span data-ahora-texto>${esc(l.texto)}</span></li>`
            return `<li class="flex items-center gap-2">${icono}<span>${esc(l.texto)}</span></li>`
          })
          .join('')}</ul>`
      : ''

  const sello = x.socia ? `<div>${SELLO}</div>` : ''
  const iconoWa = opciones.iconoWa || svg(ICONOS.whatsapp, 22, 'shrink-0')
  const wa = x.whatsapp
    ? `<a href="https://wa.me/${esc(x.whatsapp)}?text=${encodeURIComponent(opciones.mensaje)}" class="tarjeta-wa" aria-label="Escribile por WhatsApp a ${esc(x.nombre)}" target="_blank" rel="noopener" data-evento="whatsapp" data-socio="${esc(x.slug)}" data-origen="${esc(opciones.origen)}"${termino}>${iconoWa}</a>`
    : ''

  return `<article class="tarjeta tarjeta-socio${x.rubro ? ` rubro-${esc(x.rubro)}` : ''} flex h-full flex-col" data-tarjeta-socio>
  ${franja}
  <div class="flex flex-1 flex-col gap-2 px-4 pb-4">${avatar}${nombre}${textos}${chips}${lineas}${sello}<div class="flex-1"></div>
  <div class="tarjeta-pie"><span class="inline-flex items-center gap-1.5 font-bold text-accion-texto">Ver ficha${svg(ICONOS.flecha, 18, 'shrink-0')}</span>${wa}</div></div>
</article>`
}
