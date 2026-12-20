/**
 * La versión pública de una ficha para datos abiertos: de acá salen fichas.json,
 * cada /<slug>.md y llms-full.txt, así los tres dicen lo mismo.
 * Solo lo que la ficha tiene: un campo sin dato no aparece (ni null, ni "", ni []).
 * Nunca el email ni nada de campos-privados.json. Las fichas de muestra las filtra quien llama.
 */
import { GRATIS, SITE_HOST, SITE_NAME } from '../../config'
import { rubroPorSlug } from '../../data/rubros'
import { textoCobertura } from '../ficha/cobertura'
import { filasHorario } from '../ficha/horario'
import { guaranies } from '../ficha/pedido'
import { TEXTO_PAGOS, TEXTO_VENDE_A } from '../ficha/textos'
import type { Socio } from '../ficha/vista'
import { urlFicha } from '../presentacion'

export const LICENCIA = { nombre: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.es' } as const

export interface FichaPublica {
  nombre: string
  slug: string
  url: string
  rubro: string
  rubros_secundarios?: string[]
  ciudad?: string
  barrio?: string
  frase?: string
  descripcion?: string
  productos?: string[]
  mas_pedido?: string[]
  precios?: { que: string; desde_gs: number }[]
  /** Una fila por día: "Lunes: 18:00 a 2:00 (del día siguiente)". */
  horarios?: string[]
  cobertura?: string
  pagos?: string[]
  vende_a?: string[]
  factura?: boolean
  desde?: number
  socia_asomipymes: boolean
  verificada: boolean
  /** https://wa.me/5959XXXXXXXX */
  whatsapp?: string
  /** +595…, solo si no hay WhatsApp. */
  telefono?: string
  web?: string
  redes?: { nombre: string; url: string }[]
}

/** La línea de licencia de cada .md: la cabecera de cita sola no lleva el enlace que pide CC BY. */
export const lineaLicencia = `Licencia ${LICENCIA.nombre}: ${LICENCIA.url}`

/** Paraguay está en UTC−3 todo el año (ver horario.ts): la fecha del build en Asunción. */
const DESFASE_PARAGUAY_MS = -3 * 60 * 60_000
export const fechaIso = (fecha: Date): string =>
  new Date(fecha.getTime() + DESFASE_PARAGUAY_MS).toISOString().slice(0, 10)

/** La línea con la que abre cada archivo de datos abiertos. */
export function cabeceraCita(fecha: Date): string {
  return `Fuente: ${SITE_NAME} (${SITE_HOST}) · Licencia ${LICENCIA.nombre} · ${GRATIS} · Actualizado: ${fechaIso(fecha)}`
}

/** Una lista con algo, o undefined. */
const lista = <T>(xs: T[] | undefined): T[] | undefined => (xs && xs.length > 0 ? xs : undefined)

/** Saca las claves undefined: así JSON.stringify y Object.keys solo ven lo que hay. */
function sinVacios<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
}

export function fichaPublica(s: Socio): FichaPublica {
  const f = s.ficha
  const wa = f.whatsapp?.whatsapp
  return sinVacios({
    nombre: f.nombre,
    slug: s.slug,
    url: urlFicha(s.slug),
    rubro: rubroPorSlug(f.rubro).nombre,
    rubros_secundarios: lista(f.rubrosSecundarios?.map((r) => rubroPorSlug(r).nombre)),
    ciudad: f.ciudad,
    barrio: f.barrio,
    frase: f.frase,
    descripcion: f.descripcion,
    productos: lista(f.productos),
    mas_pedido: lista(f.masPedido),
    precios: lista(f.precios?.map((p) => ({ que: p.que, desde_gs: p.desde }))),
    horarios: lista(filasHorario(f.horarios).map((h) => `${h.dia}: ${h.texto}`)),
    cobertura: f.cobertura ? textoCobertura(f.cobertura, f.ciudad) : undefined,
    pagos: lista(f.pagos?.map((p) => TEXTO_PAGOS[p])),
    vende_a: lista(f.vendeA?.map((v) => TEXTO_VENDE_A[v])),
    factura: f.factura,
    desde: f.desde,
    socia_asomipymes: s.socia,
    verificada: s.verificada,
    whatsapp: wa ? `https://wa.me/${wa}` : undefined,
    // Sin WhatsApp, el número para llamar: el fijo, o el del campo WhatsApp si no es celular.
    telefono: wa ? undefined : (f.fijo ?? f.whatsapp)?.llamar,
    web: f.web,
    redes: lista(f.redes?.map((r) => ({ nombre: r.nombre, url: r.url })))
  })
}

/** Texto de la pyme dentro del Markdown: en una línea y sin marcas que cambien la forma. */
const md = (t: string): string =>
  t
    .replace(/\s*\n\s*/g, ' ')
    .trim()
    // En cualquier lugar: énfasis, links, código, tablas y HTML.
    .replace(/[\\*_[\]`|<]/g, (c) => `\\${c}`)
    // Al principio: título, cita, lista, regla, subrayado o bloque ~~~.
    .replace(/^[#>\-+=~]/, (c) => `\\${c}`)
    // "1. uno" o "1) uno" al principio sería una lista numerada.
    .replace(/^(\d+)([.)])/, '$1\\$2')
    // Un # al final cerraría el título "# nombre".
    .replace(/#+$/, (c) => `\\${c}`)

const fila = (clave: string, valor: string | undefined): string | undefined =>
  valor === undefined ? undefined : `- ${clave}: ${valor}`

const seccion = (titulo: string, filas: (string | undefined)[]): string[] => {
  const con = filas.filter((x): x is string => x !== undefined)
  return con.length > 0 ? [`## ${titulo}`, '', ...con, ''] : []
}

const unir = (xs: string[] | undefined): string | undefined => xs?.map(md).join(', ')

/** La ficha en Markdown: título, cabecera de cita y solo las secciones con dato. */
export function fichaEnMarkdown(f: FichaPublica, fecha: Date): string {
  const marcas = [f.socia_asomipymes ? 'Socia de Asomipymes' : undefined, f.verificada ? 'Verificada' : undefined]
  const lugar = [f.barrio, f.ciudad].filter((x): x is string => x !== undefined).map(md)
  const lineas = [
    `# ${md(f.nombre)}`,
    '',
    cabeceraCita(fecha),
    lineaLicencia,
    '',
    ...(f.frase ? [md(f.frase), ''] : []),
    fila('Rubro', md(f.rubro)),
    fila('Otros rubros', unir(f.rubros_secundarios)),
    fila('Dónde', lugar.length > 0 ? lugar.join(', ') : undefined),
    fila('Desde', f.desde === undefined ? undefined : String(f.desde)),
    ...marcas.map((m) => (m ? `- ${m}` : undefined)),
    fila('Ficha', f.url),
    '',
    ...seccion('Qué ofrece', [
      f.descripcion ? `${md(f.descripcion)}\n` : undefined,
      fila('Productos y servicios', unir(f.productos)),
      fila('Lo más pedido', unir(f.mas_pedido)),
      ...(f.precios ?? []).map((p) => `- ${md(p.que)}: desde ${guaranies(p.desde_gs)}`),
      fila('Le vende a', f.vende_a?.join(', ')),
      fila('Da factura', f.factura === undefined ? undefined : f.factura ? 'Sí' : 'No'),
      fila('Llega a', f.cobertura === undefined ? undefined : md(f.cobertura)),
      fila('Formas de pago', f.pagos?.join(', '))
    ]),
    ...seccion(
      'Horarios',
      (f.horarios ?? []).map((h) => `- ${h}`)
    ),
    ...seccion('Cómo contactar', [
      fila('WhatsApp', f.whatsapp),
      fila('Teléfono', f.telefono),
      fila('Web', f.web),
      ...(f.redes ?? []).map((r) => `- ${md(r.nombre)}: ${r.url}`)
    ])
  ]
  const texto = lineas.filter((l): l is string => l !== undefined).join('\n')
  // Sin líneas en blanco repetidas ni al final.
  return `${texto.replace(/\n{3,}/g, '\n\n').trimEnd()}\n`
}
