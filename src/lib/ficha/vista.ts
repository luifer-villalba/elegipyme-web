/**
 * Lo que las páginas saben mostrar hoy, armado desde una ficha guardada.
 * En la fase 2 las páginas pasan a leer la ficha entera y esto se achica.
 */
import { z } from 'astro/zod'
import type { FichaGuardada } from './esquema'
import { telefonoSchema } from './limpieza'

const redSchema = z.object({ clave: z.string(), nombre: z.string(), url: z.url() })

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
  web: z.url().optional(),
  redes: z.array(redSchema),
  anios: z.number().int().positive().optional(),
  logo: z.url().optional(),
  foto: z.url().optional(),
  catalogo: z.url().optional(),
  /** Descripción de más de 40 caracteres y WhatsApp: pesa más en "Pymes que capaz no conocías". */
  fichaCompleta: z.boolean()
})

export type Socio = z.infer<typeof socioSchema>

/** Una ficha guardada a lo que muestran las páginas. Lo que falta queda undefined. */
export function aVista(f: FichaGuardada, anioActual: number): Socio {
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
    telefono: d.whatsapp,
    email: d.emailPublico,
    web: d.web,
    redes: d.redes ?? [],
    anios: anios && anios > 0 ? anios : undefined,
    logo: d.logo,
    foto: d.portada,
    catalogo: d.catalogo,
    fichaCompleta: (d.descripcion?.length ?? 0) > 40 && d.whatsapp !== undefined
  }
}
