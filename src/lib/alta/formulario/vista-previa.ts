/**
 * Vista previa de la ficha mientras se carga, armada en el navegador. Mismas clases
 * y mismo orden de bloques que src/components/ficha/. Todo texto de la ficha pasa por esc().
 * Va dentro de un contenedor inert: es para mirar, no para tocar.
 */
import { RUBROS } from '../../../data/rubros'
import { esc, tarjetaHtml } from '../../../islands/tarjeta-html'
import type { Cobertura, Horarios } from '../../ficha/esquema'
import { textoCobertura } from '../../ficha/cobertura'
import { enLista, filasHorario } from '../../ficha/horario'
import { nombreCorto } from '../../ficha/nombre'
import { guaranies } from '../../ficha/pedido'
import { TEXTO_ATENCION, TEXTO_CAPACIDAD, TEXTO_ENVIO, TEXTO_PAGOS, TEXTO_VENDE_A } from '../../ficha/textos'
import { contenidoTarjeta } from '../../tarjeta'
import { iniciales } from '../../texto'

export const VISTA_VACIA = 'Tu ficha va a aparecer acá mientras la cargás.'

export interface ImagenesVista {
  logo?: string
  fotos: { url: string; pie?: string }[]
}

type Datos = Record<string, unknown>

const txt = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const lista = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean) : []
/** Solo imágenes locales (blob:) o de https; nada de javascript: ni data:. */
const urlSegura = (u: string | undefined) => (u && /^(blob:|https:)/.test(u) ? u : undefined)

/** ["En el local", "Con envíos"] → "En el local y con envíos". */
function frase<K extends string>(claves: unknown, textos: Record<K, string>): string | undefined {
  const partes = lista(claves)
    .filter((c): c is K => c in textos)
    .map((c, i) => (i === 0 ? textos[c] : textos[c].charAt(0).toLowerCase() + textos[c].slice(1)))
  return partes.length ? enLista(partes) : undefined
}

const seccion = (id: string, titulo: string, cuerpo: string, clase = 'mt-10', volanta = '') =>
  `<section class="${clase}" aria-labelledby="vp-${id}">${volanta}<h2 id="vp-${id}" class="titulo-seccion${volanta ? ' mt-1' : ''}">${esc(titulo)}</h2>${cuerpo}</section>`

const filasDl = (filas: { dt: string; dd: string }[], claseFila: string, claseDt: string) =>
  filas.length
    ? `<dl class="mt-3 grid gap-3 sm:grid-cols-2">${filas
        .map(
          (f) =>
            `<div class="${claseFila}"><dt class="${claseDt}">${esc(f.dt)}</dt><dd class="mt-0.5 font-semibold">${esc(f.dd)}</dd></div>`
        )
        .join('')}</dl>`
    : ''

function cabecera(f: Datos, nombre: string | undefined, logo: string | undefined, rubro: string | undefined): string {
  const lugar = [txt(f.barrio), txt(f.ciudad)].filter(Boolean).join(', ')
  const meta = [rubro, lugar].filter(Boolean).join(' · ')
  const fr = txt(f.frase)
  const partes = [
    logo
      ? `<img src="${esc(logo)}" alt="${nombre ? `Logo de ${esc(nombre)}` : 'Logo'}" width="96" height="96" class="h-24 w-24 rounded-md border border-borde bg-superficie object-contain">`
      : '',
    nombre ? `<h2 class="h1 break-words">${esc(nombre)}</h2>` : '',
    meta ? `<p class="text-meta">${esc(meta)}</p>` : '',
    fr ? `<p class="bajada">${esc(fr)}</p>` : ''
  ].filter(Boolean)
  return partes.length ? `<header class="flex flex-col gap-2">${partes.join('')}</header>` : ''
}

function queOfrece(f: Datos): string {
  const desc = txt(f.descripcion)
  const productos = lista(f.productos)
  const precios = (Array.isArray(f.precios) ? f.precios : [])
    .map((p) => (p && typeof p === 'object' ? (p as { que?: unknown; desde?: unknown }) : {}))
    .filter(
      (p): p is { que: string; desde: number } => Boolean(txt(p.que)) && typeof p.desde === 'number' && p.desde > 0
    )
  const cuerpo = [
    desc ? `<p class="mt-3 text-lg whitespace-pre-line">${esc(desc)}</p>` : '',
    productos.length
      ? `<ul class="mt-4 flex flex-wrap gap-2" aria-label="Productos y servicios">${productos.map((p) => `<li class="rounded-full bg-gris px-3 py-1 text-sm font-semibold">${esc(p)}</li>`).join('')}</ul>`
      : '',
    precios.length
      ? `<ul class="tarjeta mt-5 grid gap-1.5 p-4">${precios.map((p) => `<li class="flex items-baseline justify-between gap-3 font-semibold"><span>${esc(p.que.trim())}</span><span class="text-secundario">Desde ${esc(guaranies(p.desde))}</span></li>`).join('')}</ul>`
      : ''
  ].join('')
  return cuerpo ? seccion('ofrece', 'Qué ofrece', cuerpo) : ''
}

function fotos(f: Datos, imgs: ImagenesVista): string {
  const nombre = txt(f.nombre)
  const items = imgs.fotos
    .map((x) => ({ url: urlSegura(x.url), pie: txt(x.pie) }))
    .filter((x): x is { url: string; pie: string | undefined } => Boolean(x.url))
  if (!items.length) return ''
  const lis = items
    .map(
      (x, i) =>
        `<li><figure><img src="${esc(x.url)}" alt="${esc(x.pie ?? (nombre ? `Foto ${i + 1} de ${nombre}` : `Foto ${i + 1}`))}" class="aspect-square w-full rounded-md object-cover">${x.pie ? `<figcaption class="mt-1.5 text-sm text-secundario">${esc(x.pie)}</figcaption>` : ''}</figure></li>`
    )
    .join('')
  return seccion('trabajos', 'Fotos', `<ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">${lis}</ul>`)
}

function pymeAPyme(f: Datos): string {
  const vendeA = lista(f.vendeA).filter((v): v is keyof typeof TEXTO_VENDE_A => v in TEXTO_VENDE_A)
  const busca = lista(f.busca)
  const textoVendeA = vendeA
    .map((v, i) => (i === 0 || v === 'estado' ? TEXTO_VENDE_A[v] : TEXTO_VENDE_A[v].toLocaleLowerCase('es')))
    .join(', ')
  const capacidad = txt(f.capacidad)
  const hechos = [
    vendeA.some((v) => v !== 'consumidor') && { dt: 'Le vende a', dd: textoVendeA },
    f.factura === true && { dt: 'Factura', dd: 'Emite factura legal' },
    txt(f.pedidoMinimo) && { dt: 'Pedido mínimo', dd: txt(f.pedidoMinimo) as string },
    capacidad &&
      capacidad in TEXTO_CAPACIDAD && {
        dt: 'Capacidad',
        dd: TEXTO_CAPACIDAD[capacidad as keyof typeof TEXTO_CAPACIDAD]
      }
  ].filter((h): h is { dt: string; dd: string } => Boolean(h))
  if (!hechos.length && !busca.length) return ''
  const nombre = txt(f.nombre)
  const titulo = busca.length && nombre ? `${nombreCorto(nombre)} vende y también compra` : 'Para empresas'
  const cuerpo =
    filasDl(hechos, 'rounded-md border border-secundario p-3', 'suave text-sm font-bold').replace('mt-3', 'mt-4') +
    (busca.length
      ? `<div class="mt-5 rounded-md bg-superficie p-4 text-texto"><h3 class="volanta text-secundario">Lo que busca</h3><ul class="mt-2 grid list-disc gap-1.5 pl-5 marker:text-meta">${busca.map((b) => `<li class="font-semibold">${esc(b)}</li>`).join('')}</ul></div>`
      : '')
  return seccion(
    'p2p',
    titulo,
    cuerpo,
    'banda-oscura mt-10 rounded-lg p-5',
    '<p class="volanta text-resaltado">Pyme a pyme</p>'
  )
}

function dondeYCuando(f: Datos): string {
  const ciudad = txt(f.ciudad)
  const lugar = [txt(f.barrio), ciudad].filter(Boolean).join(', ')
  const cob =
    f.cobertura && typeof f.cobertura === 'object' ? textoCobertura(f.cobertura as Cobertura, ciudad) : undefined
  let horarios: { dia: string; texto: string }[] = []
  try {
    horarios = f.horarios && typeof f.horarios === 'object' ? filasHorario(f.horarios as Horarios) : []
  } catch {
    horarios = []
  }
  const filas = [
    lugar && { dt: 'Dónde está', dd: lugar },
    cob && { dt: 'Hasta dónde llega', dd: cob },
    ...horarios.map((h) => ({ dt: h.dia, dd: h.texto }))
  ].filter((x): x is { dt: string; dd: string } => Boolean(x))
  if (!filas.length) return ''
  const titulo = horarios.length ? (lugar || cob ? 'Horarios y dónde estamos' : 'Horarios') : 'Dónde estamos'
  return seccion('donde', titulo, filasDl(filas, 'tarjeta p-3', 'text-sm font-bold text-secundario'))
}

function comoComprar(f: Datos): string {
  const wa =
    f.whatsapp && typeof f.whatsapp === 'object' ? txt((f.whatsapp as { mostrar?: unknown }).mostrar) : undefined
  const filas = [
    { dt: 'WhatsApp', dd: wa },
    { dt: 'Cómo atiende', dd: frase(f.atencion, TEXTO_ATENCION) },
    { dt: 'Envío', dd: frase(f.envio, TEXTO_ENVIO) },
    { dt: 'Medios de pago', dd: frase(f.pagos, TEXTO_PAGOS) },
    { dt: 'Tiempo de entrega', dd: txt(f.entrega) }
  ].filter((x): x is { dt: string; dd: string } => Boolean(x.dd))
  return filas.length
    ? seccion('comprar', 'Cómo comprar', filasDl(filas, 'tarjeta p-3', 'text-sm font-bold text-secundario'))
    : ''
}

/** HTML de la vista previa, solo con lo que ya está cargado. */
export function vistaPreviaHtml(f: Datos, imagenes: ImagenesVista): string {
  const nombre = txt(f.nombre)
  const logo = urlSegura(imagenes.logo)
  const rubroElegido = RUBROS.find((r) => r.slug === f.rubro)
  const rubro = rubroElegido?.nombre
  const tarjeta = nombre
    ? tarjetaHtml(
        {
          slug: '',
          nombre,
          // Sin rubro elegido, la tarjeta queda con la terracota de acción.
          rubro: rubroElegido?.slug ?? '',
          rubroNombre: rubro ?? '',
          contenido: contenidoTarjeta({
            rubroNombre: rubro ?? '',
            especialidad: txt(f.frase),
            descripcion: txt(f.descripcion),
            servicios: lista(f.productos),
            ciudad: txt(f.ciudad),
            barrio: txt(f.barrio),
            ficha: {
              horarios: f.horarios && typeof f.horarios === 'object' ? (f.horarios as Horarios) : undefined,
              factura: f.factura === true,
              desde: typeof f.desde === 'number' ? f.desde : undefined,
              cobertura: f.cobertura && typeof f.cobertura === 'object' ? (f.cobertura as Cobertura) : undefined
            }
          }),
          logo,
          iniciales: iniciales(nombre),
          avatar: 'bg-accion text-sobre-color'
        },
        { mensaje: '', origen: 'vista-previa' }
      )
    : ''
  const bloques = [
    cabecera(f, nombre, logo, rubro),
    queOfrece(f),
    fotos(f, imagenes),
    pymeAPyme(f),
    dondeYCuando(f),
    comoComprar(f)
  ].filter(Boolean)
  if (!tarjeta && !bloques.length) return `<p class="text-secundario">${VISTA_VACIA}</p>`
  const enBuscador = tarjeta
    ? `<div><p class="volanta text-secundario">Así sale en el buscador</p><div class="mt-2">${tarjeta}</div></div>`
    : ''
  return `<div inert class="flex flex-col gap-8">${enBuscador}<div>${bloques.join('')}</div></div>`
}
