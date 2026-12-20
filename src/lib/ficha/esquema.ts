/**
 * La ficha de una pyme: el contrato único entre el formulario, la base y el sitio.
 *
 * - fichaSchema: lo que se guarda en fichas.datos y lee el build. Solo exige
 *   nombre y rubro; el resto valida formato y máximos. Así el dueño puede
 *   editar una ficha incompleta sin que el sitio deje de construirse.
 * - solicitudSchema: además pide lo obligatorio del formulario de alta.
 * - privadoSchema: lo que nunca se publica (tabla privados).
 */
import { z } from 'astro/zod'
import { RUBROS } from '../../data/rubros'
import camposPrivados from './campos-privados.json'
import { telefonoSchema } from './limpieza'

/** Claves de privadoSchema. validate-build las busca en dist/ y frena si aparecen. */
export const CAMPOS_PRIVADOS: readonly string[] = camposPrivados

const SLUGS_DE_RUBRO = RUBROS.map((r) => r.slug)
// El año tope se calcula al validar, no al cargar: en Workers la hora al cargar el módulo es 1970.
const noEsFuturo = (anio: number): boolean => anio <= new Date().getFullYear()

const rubroSchema = z.string().refine((r) => SLUGS_DE_RUBRO.includes(r), 'Elegí un rubro de la lista.')
/** Solo https: un javascript: o data: en un href sería una puerta abierta. */
export const urlSchema = z.url({ protocol: /^https$/, error: 'Tiene que ser un link que empiece con https://' })
/** Ruta local de las imágenes de las fichas de muestra (viven en public/muestra/). */
const RUTA_MUESTRA = /^\/muestra\/[a-z0-9-]+\.(svg|png|webp)$/
/** Una imagen: link https o ruta local de muestra. Solo las imágenes aceptan rutas locales. */
export const imagenSchema = z.string().refine((v) => urlSchema.safeParse(v).success || RUTA_MUESTRA.test(v), {
  error: 'Tiene que ser un link que empiece con https://'
})
const corto = (max: number) => z.string().trim().min(1).max(max, `Como mucho ${max} letras.`)

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/
const horarioSchema = z
  .object({ abre: z.string().regex(HORA), cierra: z.string().regex(HORA) })
  // Si cierra antes de abrir (18:00 a 02:00), cierra al día siguiente. Abrir y cerrar a la misma hora no sirve.
  .refine((h) => h.abre !== h.cierra, 'La hora de cierre tiene que ser distinta de la de apertura.')

const DIAS = ['lu', 'ma', 'mi', 'ju', 'vi', 'sa', 'do'] as const

const coberturaSchema = z
  .object({
    tipo: z.enum(['ciudad', 'ciudades', 'central', 'pais']),
    ciudades: z.array(corto(60)).optional()
  })
  .refine((c) => c.tipo !== 'ciudades' || (c.ciudades?.length ?? 0) > 0, {
    message: 'Escribí al menos una ciudad.',
    path: ['ciudades']
  })

const redSchema = z.object({ clave: z.string(), nombre: z.string(), url: urlSchema })

export const fichaSchema = z
  .object({
    // A. Identidad
    nombre: corto(80),
    logo: imagenSchema.optional(),
    frase: corto(90).optional(),
    rubro: rubroSchema,
    rubrosSecundarios: z.array(rubroSchema).max(2, 'Como mucho 2 rubros más.').optional(),
    portada: imagenSchema.optional(),
    // B. Qué ofrece
    productos: z.array(corto(40)).max(12, 'Como mucho 12 productos.').optional(),
    descripcion: z.string().trim().min(1).max(600, 'Como mucho 600 letras.').optional(),
    fotos: z
      .array(z.object({ url: imagenSchema, pie: corto(80).optional() }))
      .max(8)
      .optional(),
    precios: z
      .array(z.object({ que: corto(60), desde: z.number().int().positive() }))
      .max(5)
      .optional(),
    masPedido: z.array(corto(60)).max(3).optional(),
    catalogo: urlSchema.optional(),
    // C. Pyme a pyme
    vendeA: z.array(z.enum(['consumidor', 'empresas', 'mayoristas', 'revendedores', 'estado'])).optional(),
    busca: z.array(corto(60)).max(5).optional(),
    factura: z.boolean().optional(),
    pedidoMinimo: corto(80).optional(),
    capacidad: z.enum(['solo', '2-5', '6-20', 'mas-20']).optional(),
    // D. Cómo comprar
    whatsapp: telefonoSchema.optional(),
    atencion: z.array(z.enum(['local', 'cita', 'envios', 'domicilio', 'online'])).optional(),
    ciudad: corto(60).optional(),
    barrio: corto(60).optional(),
    cobertura: coberturaSchema.optional(),
    envio: z.array(z.enum(['no', 'propio', 'encomienda', 'retiro'])).optional(),
    horarios: z.partialRecord(z.enum(DIAS), z.array(horarioSchema)).optional(),
    pagos: z.array(z.enum(['efectivo', 'transferencia', 'tarjeta', 'qr', 'billetera'])).optional(),
    comoPedir: z.array(corto(120)).max(3).optional(),
    entrega: corto(80).optional(),
    // E. Confianza
    desde: z.number().int().min(1900).refine(noEsFuturo, 'Ese año todavía no llegó.').optional(),
    detras: z.object({ nombre: corto(40), foto: imagenSchema.optional() }).optional(),
    preguntas: z
      .array(z.object({ p: corto(120), r: corto(400) }))
      .max(4)
      .optional(),
    certificaciones: z.array(corto(80)).max(5).optional(),
    // F. Dónde
    direccion: z
      .object({
        texto: corto(120),
        referencia: corto(120).optional(),
        lat: z.number().min(-90).max(90).optional(),
        lng: z.number().min(-180).max(180).optional()
      })
      .optional(),
    redes: z.array(redSchema).optional(),
    web: urlSchema.optional(),
    fijo: telefonoSchema.optional(),
    emailPublico: z.email('Revisá el email.').optional()
  })
  .superRefine((f, ctx) => {
    if (f.rubrosSecundarios?.includes(f.rubro))
      ctx.addIssue({ code: 'custom', path: ['rubrosSecundarios'], message: 'Ya es tu rubro principal.' })
  })

/**
 * Los obligatorios del formulario (spec, sección 3). Aparte del esquema porque Zod no corre
 * los refinamientos mientras falle la forma, y el formulario necesita saber qué falta en cada paso.
 */
export function faltantesDeSolicitud(f: Partial<Ficha>): { campo: string; mensaje: string }[] {
  const faltan: { campo: string; mensaje: string }[] = []
  const falta = (campo: string, mensaje: string) => faltan.push({ campo, mensaje })
  if (!f.logo) falta('logo', 'Subí el logo de tu pyme.')
  if (!f.frase) falta('frase', 'Escribí una frase que cuente qué hacés.')
  if ((f.productos?.length ?? 0) < 3) falta('productos', 'Escribí al menos 3 productos o servicios.')
  if ((f.descripcion?.length ?? 0) < 80) falta('descripcion', 'Contá un poco más: al menos 80 letras.')
  if (!f.vendeA?.length) falta('vendeA', 'Elegí a quién le vendés.')
  if (!f.whatsapp?.whatsapp) falta('whatsapp', 'Tiene que ser un celular, como 0981 234 567.')
  if (!f.atencion?.length) falta('atencion', 'Elegí cómo atendés.')
  if (!f.ciudad) falta('ciudad', 'Escribí tu ciudad.')
  if (!f.cobertura) falta('cobertura', 'Elegí hasta dónde llegás.')
  return faltan
}

/**
 * El alta nueva pide si da factura (D-049). Va aparte de `faltantesDeSolicitud` para que el nivel
 * no dependa del dato: las fichas de antes no lo tienen y no se tocan (spec parte 5, §3).
 */
export function faltaFactura(f: Partial<Ficha>): { campo: string; mensaje: string } | undefined {
  if (typeof f.factura === 'boolean') return undefined
  return { campo: 'factura', mensaje: 'Contanos si das factura.' }
}

/**
 * Quien no da factura tiene que contar por qué (D-049). Regla cruzada entre la ficha y lo privado:
 * la usan el formulario y el servidor. El motivo es privado: solo lo ve el panel.
 */
export function faltaMotivoSinFactura(
  ficha: Partial<Ficha>,
  privado: Record<string, unknown>
): { campo: string; mensaje: string } | undefined {
  if (ficha.factura !== false) return undefined
  const motivo = privado.motivoSinFactura
  if (typeof motivo === 'string' && motivo.trim()) return undefined
  return { campo: 'motivoSinFactura', mensaje: 'Contanos por qué no das factura.' }
}

/** Lo que pide el formulario de alta además de la forma (obligatorios del spec, sección 3). */
export const solicitudSchema = fichaSchema.superRefine((f, ctx) => {
  const falta = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
  // Las rutas locales son de las fichas de muestra: un formulario real nunca las acepta.
  const reSubir = (path: (string | number)[], v: string | undefined) => {
    if (v?.startsWith('/')) ctx.addIssue({ code: 'custom', path, message: 'Subí la imagen de nuevo.' })
  }
  reSubir(['logo'], f.logo)
  reSubir(['portada'], f.portada)
  f.fotos?.forEach((foto, i) => {
    reSubir(['fotos', i, 'url'], foto.url)
  })
  reSubir(['detras', 'foto'], f.detras?.foto)
  for (const e of faltantesDeSolicitud(f)) falta(e.campo, e.mensaje)
})

export const fichaGuardadaSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  socia: z.boolean(),
  verificada: z.boolean(),
  nivel: z.enum(['lista', 'completa', 'destacable']).nullable(),
  datos: fichaSchema
})

/**
 * Quien es del negocio cuenta qué es en él; quien carga una pyme que conoce, no (plan 2026-12-19, T4).
 * Regla cruzada dentro de lo privado: la usan el formulario y el servidor.
 */
export function faltaCargo(privado: Record<string, unknown>): { campo: string; mensaje: string } | undefined {
  if (privado.esDueno !== true || typeof privado.contactoCargo === 'string') return undefined
  return { campo: 'contactoCargo', mensaje: 'Elegí qué sos en el negocio.' }
}

/**
 * El RUC y la cédula ya no se piden (D-053); quedan opcionales por las solicitudes guardadas antes.
 * esDueno: si quien carga es del negocio o lo conoce. Es obligatorio desde T4; las solicitudes
 * de antes no lo tienen, y el panel las lee igual porque no pasan por este esquema.
 */
export const privadoSchema = z.object({
  esDueno: z.boolean('Contanos si es tu negocio.'),
  contactoNombre: corto(80),
  contactoCargo: z.enum(['dueno', 'socio', 'encargado', 'familiar']).optional(),
  contactoWhatsapp: telefonoSchema,
  contactoEmail: z.email('Revisá el email.').optional(),
  ruc: z
    .string()
    .regex(/^\d{3,9}-\d$/, 'Escribí el RUC con el guion, como 80012345-6.')
    .optional(),
  cedula: z
    .string()
    .regex(/^\d{3,9}$/, 'Escribí la cédula solo con números.')
    .optional(),
  razonSocial: corto(120).optional(),
  motivoSinFactura: z
    .string()
    .trim()
    .min(10, 'Contá un poco más: al menos 10 letras.')
    .max(200, 'Como mucho 200 letras.')
    .optional(),
  esSocia: z.enum(['si', 'no', 'quiero']),
  numeroSocia: corto(20).optional(),
  comoSeEntero: corto(120).optional(),
  aceptaDatosReales: z.literal(true, 'Marcá la casilla para seguir.'),
  aceptaPublicacion: z.literal(true, 'Marcá la casilla para seguir.')
})

export type Ficha = z.infer<typeof fichaSchema>
export type FichaGuardada = z.infer<typeof fichaGuardadaSchema>
export type Privado = z.infer<typeof privadoSchema>
/** Horarios por día (lu a do), cada uno con sus franjas. */
export type Horarios = NonNullable<Ficha['horarios']>
export type Cobertura = NonNullable<Ficha['cobertura']>
