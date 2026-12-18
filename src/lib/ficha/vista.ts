/**
 * Lo que las páginas saben mostrar, armado desde una ficha guardada.
 * Además de los campos planos de siempre, lleva la ficha entera (`ficha`),
 * si está verificada y si es una ficha de muestra, para que las páginas
 * de la fase 2 lean todo de acá y los campos planos se vayan achicando.
 */
import { z } from 'astro/zod'
import { type FichaGuardada, fichaSchema, imagenSchema, urlSchema } from './esquema'
import { telefonoSchema } from './limpieza'

const redSchema = z.object({ clave: z.string(), nombre: z.string(), url: urlSchema })

export const socioSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  nombre: z.string().min(1),
  rubro: z.string(),
  especialidad: z.string().optional(),
  descripcion: z.string().optional(),
  servicios: z.array(z.string()),
  ciudad: z.string().optional(),
  barrio: z.string().optional(),
  telefono: telefonoSchema.optional(),
  email: z.email().optional(),
  web: urlSchema.optional(),
  redes: z.array(redSchema),
  anios: z.number().int().positive().optional(),
  logo: imagenSchema.optional(),
  foto: imagenSchema.optional(),
  catalogo: urlSchema.optional(),
  /** Descripción de más de 40 caracteres y WhatsApp: pesa más en "Pymes que capaz no conocías". */
  fichaCompleta: z.boolean(),
  /** Socia de Asomipymes: solo entonces va el sello. */
  socia: z.boolean(),
  /** Los datos de la ficha, tal como están guardados. */
  ficha: fichaSchema,
  /** Si la ficha pasó la verificación. */
  verificada: z.boolean(),
  /** Si es una ficha de muestra (datos y fotos de ejemplo). */
  muestra: z.boolean(),
  /** Qué tan completa está, guardado al recibirla o editarla. Las fichas viejas no tienen. */
  nivel: z.enum(['lista', 'completa', 'destacable']).nullable()
})

export type Socio = z.infer<typeof socioSchema>

/** Una ficha guardada a lo que muestran las páginas. Lo que falta queda undefined. */
export function aVista(f: FichaGuardada, anioActual: number, { muestra = false }: { muestra?: boolean } = {}): Socio {
  const d = f.datos
  const anios = d.desde !== undefined ? anioActual - d.desde : undefined
  return {
    slug: f.slug,
    nombre: d.nombre,
    rubro: d.rubro,
    especialidad: d.frase,
    descripcion: d.descripcion,
    servicios: d.productos ?? [],
    ciudad: d.ciudad,
    barrio: d.barrio,
    // Sin WhatsApp, el fijo: así hay "Llamar", vCard y telephone igual.
    telefono: d.whatsapp ?? d.fijo,
    email: d.emailPublico,
    web: d.web,
    redes: d.redes ?? [],
    anios: anios && anios > 0 ? anios : undefined,
    logo: d.logo,
    foto: d.portada,
    catalogo: d.catalogo,
    fichaCompleta: (d.descripcion?.length ?? 0) > 40 && d.whatsapp?.whatsapp !== undefined,
    socia: f.socia,
    ficha: d,
    verificada: f.verificada,
    muestra,
    nivel: f.nivel
  }
}
