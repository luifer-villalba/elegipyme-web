import {
  FALTA_DOCUMENTO,
  type Ficha,
  faltaFactura,
  faltaMotivoSinFactura,
  faltantesDeSolicitud,
  privadoSchema,
  solicitudSchema
} from '../../ficha/esquema'
import { leerDocumento } from './correcciones'
import type { ErrorDeCampo } from '../recibir'
import { armarFicha, armarPrivado, type Borrador, type Imagenes } from './borrador'

export const PASOS = [
  { numero: 1, titulo: 'Tu negocio', seguir: 'Seguir con lo que ofrecés', volver: 'Volver al inicio' },
  { numero: 2, titulo: 'Qué ofrecés', seguir: 'Seguir con el logo y las fotos', volver: 'Volver a tu negocio' },
  { numero: 3, titulo: 'Logo y fotos', seguir: 'Seguir con dónde y cuándo', volver: 'Volver a lo que ofrecés' },
  {
    numero: 4,
    titulo: 'Dónde y cuándo',
    seguir: 'Seguir con el contacto y el cobro',
    volver: 'Volver al logo y las fotos'
  },
  { numero: 5, titulo: 'Contacto y cobro', seguir: 'Seguir con tus datos', volver: 'Volver a dónde y cuándo' },
  {
    numero: 6,
    titulo: 'Tus datos y revisión',
    seguir: 'Seguir con la revisión final',
    volver: 'Volver al contacto y el cobro'
  }
] as const

export const CAMPOS_POR_PASO: Record<number, string[]> = {
  1: ['nombre', 'rubro', 'rubrosSecundarios', 'frase'],
  2: ['productos', 'descripcion', 'vendeA', 'busca', 'precios'],
  3: ['logo', 'fotos'],
  4: ['atencion', 'ciudad', 'barrio', 'cobertura', 'envio', 'horarios', 'direccion'],
  5: ['whatsapp', 'pagos', 'factura', 'comoPedir', 'desde', 'redes', 'web', 'emailPublico'],
  6: [
    'contactoNombre',
    'contactoCargo',
    'contactoWhatsapp',
    'contactoEmail',
    'documento',
    'razonSocial',
    'motivoSinFactura',
    'esSocia',
    'numeroSocia',
    'comoSeEntero',
    'aceptaDatosReales',
    'aceptaPublicacion'
  ]
}

const FALTA: Record<string, string> = {
  nombre: 'Escribí el nombre de tu pyme.',
  rubro: 'Elegí un rubro de la lista.',
  contactoNombre: 'Escribí tu nombre y apellido.',
  contactoCargo: 'Elegí qué sos en el negocio.',
  contactoWhatsapp: 'Escribí tu WhatsApp, o marcá que es el mismo de ventas.',
  esSocia: 'Elegí si tu pyme es socia de Asomipymes.',
  aceptaDatosReales: 'Marcá la casilla para seguir.',
  aceptaPublicacion: 'Marcá la casilla para seguir.'
}

/** Los mensajes por defecto de Zod vienen en inglés: los que no son nuestros se cambian por uno en castellano. */
function mensajeDe(i: { code: string; path: PropertyKey[]; message: string }): string {
  const campo = String(i.path[0] ?? '')
  if (i.code === 'invalid_type') return FALTA[campo] ?? 'Completá este dato.'
  // Una opción sin elegir (enum o casilla) llega como invalid_value.
  if (i.code === 'invalid_value' && FALTA[campo]) return FALTA[campo]
  if (/^(Invalid|Too (small|big))/.test(i.message)) return 'Revisá este dato.'
  return i.message
}

/** El campo del formulario al que apunta un error ("fotos.2" → "fotos", "ruc" → "documento"). */
export function primero(campo: string): string {
  const p = campo.split('.')[0] ?? ''
  return p === 'ruc' || p === 'cedula' ? 'documento' : p
}

export function pasoDelCampo(campo: string): number | undefined {
  const c = primero(campo)
  for (const [paso, lista] of Object.entries(CAMPOS_POR_PASO)) {
    if (lista.includes(c)) return Number(paso)
  }
  return undefined
}

/** Los errores de un paso, en el orden de sus campos; un solo error por campo. */
export function erroresDelPaso(paso: number, b: Borrador, imagenes: Imagenes): ErrorDeCampo[] {
  const todos: ErrorDeCampo[] = []
  const agregar = (campo: string, mensaje: string) => todos.push({ campo, mensaje })
  const ficha = armarFicha(b, imagenes)
  // Zod no corre los refinamientos si falla la forma: los obligatorios se piden siempre, y primero,
  // así su mensaje gana al de Zod (que viene en inglés).
  for (const e of faltantesDeSolicitud(ficha as Partial<Ficha>)) agregar(e.campo, e.mensaje)
  const sinFactura = faltaFactura(ficha as Partial<Ficha>)
  if (sinFactura) agregar(sinFactura.campo, sinFactura.mensaje)
  const f = solicitudSchema.safeParse(ficha)
  if (!f.success) for (const i of f.error.issues) agregar(i.path.map(String).join('.'), mensajeDe(i))

  const doc = b.privado.documento ? leerDocumento(b.privado.documento) : undefined
  if (doc && 'error' in doc) agregar('documento', doc.error)
  else if (!doc) agregar('documento', FALTA_DOCUMENTO)
  const privado = armarPrivado(b)
  const p = privadoSchema.safeParse(privado)
  if (!p.success) for (const i of p.error.issues) agregar(primero(i.path.map(String).join('.')), mensajeDe(i))
  const motivo = faltaMotivoSinFactura(ficha as Partial<Ficha>, privado)
  if (motivo) agregar(motivo.campo, motivo.mensaje)

  const orden = CAMPOS_POR_PASO[paso] ?? []
  const vistos = new Set<string>()
  return todos
    .filter((e) => pasoDelCampo(e.campo) === paso)
    .filter((e) => (vistos.has(primero(e.campo)) ? false : vistos.add(primero(e.campo))))
    .sort((a, z) => orden.indexOf(primero(a.campo)) - orden.indexOf(primero(z.campo)))
}
