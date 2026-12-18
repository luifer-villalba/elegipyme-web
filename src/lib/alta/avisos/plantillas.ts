/**
 * Los cuatro emails de aviso (spec §6). Cada uno sale en texto y en HTML mínimo; todo dato
 * pasa por esc(). Los datos privados (RUC, cédula, razón social) van solo en el del dueño.
 */
import { esc } from '../../../islands/tarjeta-html'
import type { Sitio } from '../panel/mensajes'
import { filasPrivados, nombreRubro, textosChequeos } from '../panel/vista-panel'

export interface Email {
  asunto: string
  texto: string
  html: string
}

type Datos = Record<string, unknown>
type Privado = Record<string, unknown> | null

const txt = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => Boolean(txt(x))) : [])
const base = (s: Sitio) => s.url.replace(/\/+$/, '')
const nombre = (d: Datos) => txt(d.nombre) ?? 'tu negocio'

function hola(p: Privado): string {
  const n = txt(p?.contactoNombre)?.split(/\s+/)[0]
  return n ? `Hola, ${n}.` : 'Hola.'
}

/**
 * Párrafos → email. Una línea que empieza con "· " es un ítem de lista. Solo los links del sitio
 * quedan como <a>: lo que escribió la persona nunca se vuelve un link que se pueda tocar.
 */
function armar(asunto: string, parrafos: (string | undefined | false)[], sitio: Sitio): Email {
  const p = [...parrafos.filter((x): x is string => Boolean(x)), sitio.nombre]
  const propio = esc(`${base(sitio)}/`)
  const link = (t: string) =>
    esc(t).replace(/https:\/\/[^\s<]+/g, (u) => (u.startsWith(propio) ? `<a href="${u}">${u}</a>` : u))
  const html = p
    .map((x) => {
      const lineas = x.split('\n')
      if (lineas.every((l) => l.startsWith('· ')))
        return `<ul>${lineas.map((l) => `<li>${link(l.slice(2))}</li>`).join('')}</ul>`
      return `<p>${lineas.map(link).join('<br>')}</p>`
    })
    .join('\n')
  return { asunto, texto: p.join('\n\n'), html }
}

/** Lo que se publicaría, en líneas "Etiqueta: valor", solo lo que tiene dato. */
function resumen(d: Datos): string {
  const tel = d.whatsapp as { mostrar?: string } | undefined
  const filas: [string, string | undefined][] = [
    ['Nombre', txt(d.nombre)],
    ['Rubro', nombreRubro(txt(d.rubro) ?? null)],
    ['Frase', txt(d.frase)],
    ['Ciudad', [txt(d.barrio), txt(d.ciudad)].filter(Boolean).join(', ') || undefined],
    ['WhatsApp', txt(tel?.mostrar)],
    ['Productos', lista(d.productos).join(', ') || undefined]
  ]
  return filas
    .filter(([, v]) => v)
    .map(([k, v]) => `· ${k}: ${v}`)
    .join('\n')
}

export function emailNueva(a: { id: string; datos: Datos; privado: Privado; chequeos: unknown }, sitio: Sitio): Email {
  const privados = filasPrivados(a.privado)
    .map((f) => `· ${f.dt}: ${f.dd}`)
    .join('\n')
  const chequeos = textosChequeos(a.chequeos)
    .map((c) => `· ${c.texto}`)
    .join('\n')
  return armar(
    `Nueva ficha: ${nombre(a.datos)}`,
    [
      `Llegó una ficha nueva para revisar: ${nombre(a.datos)}.`,
      resumen(a.datos),
      privados && `Quién la cargó (no se publica):\n${privados}`,
      chequeos && `Chequeos:\n${chequeos}`,
      `Revisala acá: ${base(sitio)}/admin#ficha=${encodeURIComponent(a.id)}`
    ],
    sitio
  )
}

// Este sale a cualquier email que escriban en el formulario: no repite lo que cargaron (salvo el
// nombre) para que nadie lo use para mandar spam desde el dominio.
export function emailRecibida(a: { datos: Datos; privado: Privado }, sitio: Sitio): Email {
  return armar(
    `Recibimos la ficha de ${nombre(a.datos)}`,
    [
      `${hola(a.privado)} Recibimos la ficha de ${nombre(a.datos)} en ${sitio.nombre}.`,
      'La vamos a revisar y te avisamos por acá cuando esté publicada o si hay que corregir algo.'
    ],
    sitio
  )
}

export function emailCorreccion(
  a: { datos: Datos; privado: Privado; motivo?: string; nota?: string },
  sitio: Sitio
): Email {
  const motivo = a.motivo && a.motivo !== 'Otro' ? `${a.motivo.replace(/\.$/, '')}.` : undefined
  const que = [motivo, txt(a.nota)].filter(Boolean).join(' ')
  return armar(
    `Hay que corregir algo en la ficha de ${nombre(a.datos)}`,
    [
      `${hola(a.privado)} Revisamos la ficha de ${nombre(a.datos)} y hay que corregir algo.`,
      que,
      'Respondé este email con el cambio y lo arreglamos nosotros.'
    ],
    sitio
  )
}

const PARA_SUMAR: [string, (d: Datos) => boolean][] = [
  ['fotos', (d) => Array.isArray(d.fotos) && d.fotos.length > 0],
  ['horario', (d) => Boolean(d.horarios)],
  ['descripción', (d) => Boolean(txt(d.descripcion))],
  ['productos', (d) => lista(d.productos).length > 0],
  ['redes', (d) => Array.isArray(d.redes) && d.redes.length > 0]
]

export function emailAprobada(a: { datos: Datos; privado: Privado; slug: string }, sitio: Sitio): Email {
  const url = `${base(sitio)}/${a.slug}`
  const faltan = PARA_SUMAR.filter(([, tiene]) => !tiene(a.datos)).map(([n]) => n)
  return armar(
    `Aprobamos la ficha de ${nombre(a.datos)}`,
    [
      `${hola(a.privado)} Aprobamos la ficha de ${nombre(a.datos)}. Sale en ${sitio.nombre} en unos minutos: ${url}`,
      'Compartila por WhatsApp e Instagram para que te encuentren.',
      `Tu cartel con el código QR, para imprimir y pegar en el local: ${url}/cartel`,
      `Imágenes para compartir, con tu código QR:\n· Para Instagram: ${url}/instagram.png\n· Para el estado de WhatsApp: ${url}/estado.png`,
      faltan.length > 0 && `Le podés sumar: ${faltan.join(', ')}. Respondé este email con lo que quieras agregar.`
    ],
    sitio
  )
}
