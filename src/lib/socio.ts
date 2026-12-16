/**
 * De una fila de la planilla a un socio publicable.
 *
 * Regla de oro: si un dato falta o no sirve, queda en undefined y la ficha no
 * lo muestra. Nunca se inventa un texto. Los datos que no sirven se avisan en
 * el build (avisos), sin frenarlo: la planilla la cargan personas.
 *
 * RUC, Contacto, Notas y Fuente no se leen: nunca llegan a la colección.
 */
import { z } from 'astro/zod'
import { MENSAJE_WHATSAPP, SLUGS_RESERVADOS, SOLO_APROBADAS } from '../config'
import { REDES, urlDeRed } from '../data/redes'
import { RUBRO_POR_DEFECTO, rubroDe } from '../data/rubros'
import { normalizar, slugificar } from './texto'

/** Descripciones que la planilla trae de relleno: se tratan como vacías. */
const DESCRIPCIONES_DE_RELLENO = new Set(
  ['Empresa asociada a ASOMIPYMES', 'Comercial', 'Servicios', 'Industrial', 'Industria', 'Industria manufacturera'].map(
    normalizar
  )
)

const telefonoSchema = z.object({
  /** 5959XXXXXXXX, para wa.me. Solo celulares. */
  whatsapp: z
    .string()
    .regex(/^5959\d{8}$/)
    .optional(),
  /** +595…, para tel:. */
  llamar: z.string().regex(/^\+595\d{8,10}$/),
  /** Como se lee en Paraguay: 0981 234 567. */
  mostrar: z.string()
})

const redSchema = z.object({ clave: z.string(), nombre: z.string(), url: z.url() })

export const socioSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  nombre: z.string().min(1),
  rubro: z.string(),
  especialidad: z.string().optional(),
  descripcion: z.string().optional(),
  descripcionLarga: z.string().optional(),
  servicios: z.array(z.string()),
  ciudad: z.string().optional(),
  barrio: z.string().optional(),
  telefono: telefonoSchema.optional(),
  email: z.email().optional(),
  web: z.url().optional(),
  redes: z.array(redSchema),
  anios: z.number().int().positive().optional(),
  destacada: z.boolean(),
  logo: z.url().optional(),
  foto: z.url().optional(),
  catalogo: z.url().optional(),
  beneficio: z.string().optional(),
  fichaAsomipymes: z.url().optional(),
  estado: z.enum(['Por verificar', 'Aprobado']),
  /** Descripción de más de 40 caracteres y teléfono: pesa más en "Pymes que capaz no conocías". */
  fichaCompleta: z.boolean()
})

export type Socio = z.infer<typeof socioSchema>
export type Telefono = z.infer<typeof telefonoSchema>

export interface Resultado {
  socios: Socio[]
  avisos: string[]
}

type Fila = Record<string, string>

/** Emojis, banderas y sus modificadores: el sitio no los muestra aunque vengan en la planilla. */
const EMOJIS = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\uFE0F|\u200D|\u20E3/gu

const texto = (v: string | undefined): string | undefined => {
  const t = v?.replace(EMOJIS, ' ').replace(/\s+/g, ' ').trim()
  return t ? t : undefined
}

/** Un texto en mayúsculas sostenidas se pasa a oración: "VENTA DE ROPA" → "Venta de ropa". */
export function suavizarMayusculas(t: string | undefined): string | undefined {
  if (!t) return t
  const letras = t.replace(/[^\p{L}]/gu, '')
  if (letras.length < 4) return t
  const mayus = letras.replace(/[^\p{Lu}]/gu, '').length
  if (mayus / letras.length < 0.7) return t
  const bajo = t.toLowerCase()
  return bajo.replace(/(^|[.!?]\s+)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
}

function url(v: string | undefined): string | undefined {
  const t = texto(v)
  if (!t) return undefined
  const conEsquema = /^https?:\/\//i.test(t) ? t : /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(t) ? `https://${t}` : undefined
  if (!conEsquema) return undefined
  try {
    const u = new URL(conEsquema)
    u.protocol = 'https:'
    return u.href
  } catch {
    return undefined
  }
}

function email(v: string | undefined): string | undefined {
  const t = texto(v)?.toLowerCase()
  return t && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(t) ? t : undefined
}

/** Un número paraguayo suelto (solo dígitos) a formato internacional, o undefined. */
function numeroPy(d: string): { e164: string; movil: boolean } | undefined {
  let n = d
  if (/^09\d{8}$/.test(n)) n = `595${n.slice(1)}`
  else if (/^9\d{8}$/.test(n)) n = `595${n}`
  else if (/^0[1-8]\d{5,8}$/.test(n)) n = `595${n.slice(1)}`
  if (/^5959\d{8}$/.test(n)) return { e164: n, movil: true }
  if (/^595[1-8]\d{5,8}$/.test(n) && n.length >= 10 && n.length <= 13) return { e164: n, movil: false }
  return undefined
}

function mostrarNumero(e164: string): string {
  const local = `0${e164.slice(3)}`
  if (/^09\d{8}$/.test(local)) return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`
  const resto = local.slice(3)
  return `${local.slice(0, 3)} ${resto.length > 4 ? `${resto.slice(0, 3)} ${resto.slice(3)}` : resto}`
}

/**
 * Teléfono de la planilla (5959XXXXXXXX, con o sin ' adelante, o en formato
 * local) a lo que usa la ficha. Si vienen dos números pegados, se separan:
 * el celular va a WhatsApp y el primero a Llamar.
 */
export function parsearTelefono(valor: string | undefined): Telefono | undefined {
  const d = (valor ?? '').replace(/\D/g, '')
  if (!d) return undefined
  let numeros = [numeroPy(d)].filter((x) => x !== undefined)
  if (numeros.length === 0 && d.length >= 16) {
    for (let corte = 9; corte <= d.length - 6 && numeros.length === 0; corte++) {
      const a = numeroPy(d.slice(0, corte))
      const b = numeroPy(d.slice(corte))
      if (a && b) numeros = [a, b]
    }
  }
  if (numeros.length === 0) return undefined
  const movil = numeros.find((x) => x.movil)
  const primero = movil ?? numeros[0]
  return {
    whatsapp: movil?.e164,
    llamar: `+${primero.e164}`,
    mostrar: mostrarNumero(primero.e164)
  }
}

export function urlWhatsApp(numero: string, mensaje = MENSAJE_WHATSAPP): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
}

function descripcion(v: string | undefined): string | undefined {
  const t = texto(v)
  if (!t || DESCRIPCIONES_DE_RELLENO.has(normalizar(t))) return undefined
  return suavizarMayusculas(t)
}

function servicios(v: string | undefined): string[] {
  const vistos = new Set<string>()
  return (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !vistos.has(normalizar(s)) && vistos.add(normalizar(s)))
}

/** Una fila a socio, o undefined si no se publica. No resuelve slugs repetidos: eso lo hace cargarFilas. */
export function filaASocio(fila: Fila, avisos: string[]): Omit<Socio, 'slug'> & { slugPedido?: string } {
  const nombre = texto(fila.Nombre) ?? ''
  const rubroPlanilla = texto(fila['Rubro Elegí Pyme'])
  const rubro = rubroDe(rubroPlanilla) ?? rubroDe(texto(fila.Rubro))
  if (!rubro)
    avisos.push(`${nombre}: rubro "${rubroPlanilla ?? fila.Rubro ?? ''}" no reconocido, va a "Otros servicios".`)
  else if (rubroPlanilla && !rubroDe(rubroPlanilla)) avisos.push(`${nombre}: "Rubro Elegí Pyme" no reconocido.`)

  const telCrudo = texto(fila['Teléfono / WhatsApp'])
  const telefono = parsearTelefono(telCrudo)
  if (telCrudo && !telefono) avisos.push(`${nombre}: teléfono "${telCrudo}" no se entiende, no se muestra.`)

  const anios = Number.parseInt(fila.Años ?? '', 10)
  const desc = descripcion(fila.Descripción)

  const redes = REDES.map((red) => ({
    clave: red.clave,
    nombre: red.nombre,
    url: urlDeRed(red, fila[red.columna])
  })).filter((r): r is { clave: string; nombre: string; url: string } => r.url !== undefined)
  for (const red of REDES) {
    if (texto(fila[red.columna]) && !redes.some((r) => r.clave === red.clave)) {
      avisos.push(`${nombre}: ${red.nombre} "${texto(fila[red.columna])}" no es un link válido.`)
    }
  }

  const estado = texto(fila.Estado) === 'Aprobado' ? 'Aprobado' : 'Por verificar'

  return {
    slugPedido: texto(fila.Slug),
    nombre,
    rubro: rubro?.slug ?? RUBRO_POR_DEFECTO,
    especialidad: suavizarMayusculas(texto(fila.Especialidad)),
    descripcion: desc,
    descripcionLarga: suavizarMayusculas(texto(fila['Descripción larga'])),
    servicios: servicios(fila.Servicios),
    ciudad: texto(fila.Ciudad),
    barrio: texto(fila.Barrio),
    telefono,
    email: email(fila.Email),
    web: url(fila.Web),
    redes,
    anios: Number.isFinite(anios) && anios > 0 ? anios : undefined,
    destacada: ['si', 'sí', 'x', 'true', '1'].includes(normalizar(fila.Destacada)),
    logo: url(fila.Logo),
    foto: url(fila['Foto (URL)']),
    catalogo: url(fila.Catalogo ?? fila.Catálogo),
    beneficio: texto(fila['Beneficio socios']),
    fichaAsomipymes: url(fila['Ficha en el sitio']),
    estado,
    fichaCompleta: (desc?.length ?? 0) > 40 && telefono !== undefined
  }
}

/** Si la fila se publica según su Estado y SOLO_APROBADAS. */
export function sePublica(fila: Fila, soloAprobadas = SOLO_APROBADAS): boolean {
  const estado = normalizar(fila.Estado)
  if (!texto(fila.Nombre)) return false
  if (estado === 'rechazado') return false
  return soloAprobadas ? estado === 'aprobado' : true
}

/**
 * Todas las filas a socios con slug único. Un slug reservado frena el build:
 * romper una ruta del sitio no es un aviso.
 */
export function cargarFilas(filas: Fila[], soloAprobadas = SOLO_APROBADAS): Resultado {
  const avisos: string[] = []
  const usados = new Map<string, string>()
  const socios: Socio[] = []
  const reservados = new Set(SLUGS_RESERVADOS)

  for (const fila of filas.filter((f) => sePublica(f, soloAprobadas))) {
    const { slugPedido, ...datos } = filaASocio(fila, avisos)
    let slug: string
    if (slugPedido) {
      slug = slugificar(slugPedido)
      if (slug !== slugPedido) avisos.push(`${datos.nombre}: la columna Slug "${slugPedido}" se usa como "${slug}".`)
      if (usados.has(slug))
        throw new Error(`Slug repetido en la columna Slug: "${slug}" (${datos.nombre} y ${usados.get(slug)}).`)
    } else {
      slug = slugificar(datos.nombre)
      if (usados.has(slug) && datos.ciudad) {
        const conCiudad = `${slug}-${slugificar(datos.ciudad)}`
        avisos.push(`${datos.nombre}: el slug "${slug}" ya lo usa ${usados.get(slug)}, queda "${conCiudad}".`)
        slug = conCiudad
      }
      for (let n = 2; usados.has(slug); n++) slug = `${slugificar(datos.nombre)}-${n}`
    }
    if (!slug) throw new Error(`No se puede armar un slug para "${datos.nombre}".`)
    if (reservados.has(slug)) {
      throw new Error(`El socio "${datos.nombre}" genera el slug reservado "${slug}". Poné otro en la columna Slug.`)
    }
    usados.set(slug, datos.nombre)
    socios.push(socioSchema.parse({ slug, ...datos }))
  }

  return { socios, avisos }
}
