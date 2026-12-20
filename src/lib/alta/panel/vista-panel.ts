/**
 * Textos y HTML del panel /admin, armados en el navegador. Todo dato de la ficha pasa por esc().
 * Sin imports de Node: lo usa la isla src/islands/panel/.
 */
import { RUBROS } from '../../../data/rubros'
import { esc } from '../../../islands/tarjeta-html'
import type { Estado } from './estados'

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  recibida: 'Recibida',
  correccion: 'Pedí corrección',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada'
}

/** Los filtros de la cola, en el orden de la spec §5. */
export const FILTROS = [
  { clave: 'recibida', etiqueta: 'Recibida' },
  { clave: 'correccion', etiqueta: 'Pedí corrección' },
  { clave: 'aprobada', etiqueta: 'Aprobada' },
  { clave: 'rechazada', etiqueta: 'Rechazada' },
  { clave: 'pendiente', etiqueta: 'Pendiente de publicar' }
] as const
export type Filtro = (typeof FILTROS)[number]['clave']

/** La consulta a /api/admin/fichas de cada filtro. */
export const consultaFiltro = (f: Filtro): string => (f === 'pendiente' ? 'pendiente=1' : `estado=${f}`)

export interface FilaPanel {
  id: string
  estado: Estado
  nombre: string | null
  rubro: string | null
  ciudad: string | null
  socia: boolean
  verificada: boolean
  pendiente: boolean
  creada: string
  chequeos: unknown
}

const CARGOS: Record<string, string> = {
  dueno: 'Dueño o dueña',
  socio: 'Socio o socia',
  encargado: 'Encargado o encargada',
  familiar: 'Familiar que ayuda'
}
const SOCIA: Record<string, string> = { si: 'Sí', no: 'No', quiero: 'Quiere serlo' }

/** "2026-12-17 14:05:00" (UTC, como lo guarda D1) → "17/12/2026". */
export function fechaCorta(cuando: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(cuando)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

export const nombreRubro = (slug: string | null): string | undefined =>
  slug ? (RUBROS.find((r) => r.slug === slug)?.nombre ?? slug) : undefined

/** Lo que el dueño tiene que mirar: duplicados, celular, logo y padrón. Si todo está bien, una línea que lo dice. */
export function textosChequeos(c: unknown): { texto: string; alerta: boolean }[] {
  if (!c || typeof c !== 'object') return []
  const x = c as { duplicados?: unknown; celular?: unknown; logo?: unknown; socia?: unknown }
  const r: { texto: string; alerta: boolean }[] = []
  if (Array.isArray(x.duplicados))
    for (const d of x.duplicados) if (typeof d === 'string') r.push({ texto: d, alerta: true })
  if (x.celular === false) r.push({ texto: 'El WhatsApp no es un celular', alerta: true })
  if (x.logo === 'chico') r.push({ texto: 'El logo es chico: se va a ver borroso', alerta: true })
  if (x.socia === 'coincide') r.push({ texto: 'Está en el padrón de socias', alerta: false })
  if (x.socia === 'no-coincide') r.push({ texto: 'Dice que es socia y no está en el padrón', alerta: true })
  if (x.socia === 'revisar') r.push({ texto: 'Dice que es socia: revisá el padrón a mano', alerta: true })
  if (!r.some((y) => y.alerta)) r.unshift({ texto: 'Ninguna alerta', alerta: false })
  return r
}

const texto = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

/** Filas de los datos privados, solo las que tienen dato. */
export function filasPrivados(p: unknown): { dt: string; dd: string; whatsapp?: string }[] {
  if (!p || typeof p !== 'object') return []
  const x = p as Record<string, unknown>
  const tel = x.contactoWhatsapp as { whatsapp?: string; mostrar?: string } | undefined
  // Las solicitudes de antes de T4 no tienen esDueno: sin el dato, no hay fila.
  const esDueno = x.esDueno === true ? 'Sí' : x.esDueno === false ? 'No, la conoce' : undefined
  const filas: { dt: string; dd: string | undefined; whatsapp?: string }[] = [
    { dt: '¿Es su negocio?', dd: esDueno },
    { dt: 'Contacto', dd: texto(x.contactoNombre) },
    { dt: 'Qué es en el negocio', dd: CARGOS[String(x.contactoCargo)] },
    { dt: 'WhatsApp', dd: texto(tel?.mostrar), whatsapp: texto(tel?.whatsapp) },
    { dt: 'Email', dd: texto(x.contactoEmail) },
    { dt: 'RUC', dd: texto(x.ruc) },
    { dt: 'Cédula', dd: texto(x.cedula) },
    { dt: 'Razón social', dd: texto(x.razonSocial) },
    { dt: 'Por qué no da factura', dd: texto(x.motivoSinFactura) },
    { dt: 'Socia de Asomipymes', dd: SOCIA[String(x.esSocia)] },
    { dt: 'Número de socia', dd: texto(x.numeroSocia) },
    { dt: 'Cómo se enteró', dd: texto(x.comoSeEntero) }
  ]
  return filas.filter((f): f is { dt: string; dd: string; whatsapp?: string } => Boolean(f.dd))
}

/** Una fila de la cola: nombre, rubro, ciudad, fecha y alertas. Es un botón que abre la revisión. */
export function filaHtml(f: FilaPanel): string {
  const alertas = textosChequeos(f.chequeos).filter((c) => c.alerta).length
  const meta = [nombreRubro(f.rubro), f.ciudad, fechaCorta(f.creada)].filter(Boolean).map((t) => esc(String(t)))
  const marcas = [
    f.socia ? 'Socia' : '',
    f.verificada ? 'Verificada' : '',
    f.pendiente ? 'Pendiente de publicar' : '',
    alertas ? (alertas === 1 ? '1 alerta' : `${alertas} alertas`) : ''
  ].filter(Boolean)
  const claseMarcas = alertas ? 'text-sm font-semibold text-accion-texto' : 'text-sm font-semibold'
  return `<li><button type="button" class="tarjeta flex min-h-11 w-full flex-col items-start gap-1 p-4 text-left" data-abrir="${esc(f.id)}">
<span class="font-display text-lg font-bold">${esc(f.nombre ?? f.id)}</span>
${meta.length ? `<span class="text-sm text-secundario">${meta.join(' · ')}</span>` : ''}
${marcas.length ? `<span class="${claseMarcas}">${marcas.map((m) => esc(m)).join(' · ')}</span>` : ''}
</button></li>`
}
