/**
 * "Que te ayude tu IA a completar": el prompt que la pyme pega en su IA (ChatGPT, Gemini…)
 * y el lector de lo que la IA le devuelve. Corre en el navegador: nada sale de acá hasta que
 * la persona toca Enviar, como el resto del formulario.
 *
 * El prompt no pide nada privado (contacto, RUC, cédula): eso se carga a mano en el paso 6.
 * Si la IA igual lo manda, se ignora: solo se leen las claves de CAMPOS.
 */
import { RUBROS } from '../../../data/rubros'
import { REDES, urlDeRed } from '../../../data/redes'
import { type Ficha, fichaSchema } from '../../ficha/esquema'
import { limpiarEmail, limpiarUrl, parsearTelefono } from '../../ficha/limpieza'

/** Lo que se lee de la respuesta, con el nombre que se muestra en el aviso. */
const CAMPOS = {
  nombre: 'el nombre',
  rubro: 'el rubro',
  rubrosSecundarios: 'los otros rubros',
  frase: 'la frase',
  productos: 'los productos',
  descripcion: 'la descripción',
  vendeA: 'a quién le vendés',
  busca: 'lo que buscás',
  precios: 'los precios',
  atencion: 'cómo atendés',
  ciudad: 'la ciudad',
  barrio: 'el barrio',
  cobertura: 'hasta dónde llegás',
  envio: 'el envío',
  horarios: 'los horarios',
  direccion: 'la dirección',
  whatsapp: 'el WhatsApp',
  pagos: 'las formas de pago',
  factura: 'si das factura',
  comoPedir: 'cómo pedir',
  desde: 'el año en que arrancaste',
  redes: 'las redes',
  web: 'la web',
  emailPublico: 'el email'
} as const satisfies Partial<Record<keyof Ficha, string>>

type Campo = keyof typeof CAMPOS

const RUBROS_TEXTO = RUBROS.map((r) => `${r.slug} (${r.nombre})`).join(', ')

export const PROMPT_IA = `¡Hola! Quiero sumar mi negocio a Entre Pymes, un directorio gratis de pymes de Paraguay donde la gente te encuentra y te escribe por WhatsApp. Ayudame a armar mi ficha.

Cómo quiero que lo hagas:
- Preguntame de a poco, de a 2 o 3 cosas por vez, con buena onda y en español de Paraguay (con "vos").
- Arrancá por lo básico: cómo se llama mi negocio, qué vendo o qué servicio doy, y en qué ciudad estoy.
- Después preguntame lo demás: a quién le vendo, horarios, cómo atiendo, hasta dónde llego, formas de pago, si doy factura, mi WhatsApp del negocio, redes y web.
- Si no sé algo o no quiero decirlo, salteamos. No inventes nada: lo que no te dije, no va.
- Con lo que te cuente, escribí vos la frase y la descripción, cortitas y claras: cosas concretas (qué hago, para quién, cómo), sin palabras de propaganda.
- No me pidas RUC, cédula ni datos personales: eso no va acá.

Cuando terminemos, dame todo en un solo bloque de código JSON con este formato. Poné solo los campos que tengas y respetá los valores permitidos:

\`\`\`json
{
  "nombre": "Nombre del negocio",
  "rubro": "uno de los rubros de abajo",
  "rubrosSecundarios": ["hasta 2 rubros más de la lista"],
  "frase": "Qué hacés en una línea, hasta 90 letras",
  "productos": ["hasta 12 productos o servicios, cada uno hasta 40 letras"],
  "descripcion": "Entre 80 y 600 letras: qué hacés, cómo trabajás, qué te diferencia",
  "vendeA": ["consumidor", "empresas", "mayoristas", "revendedores", "estado"],
  "busca": ["hasta 5 cosas que tu negocio necesita comprar a otras pymes"],
  "precios": [{ "que": "Producto", "desde": 50000 }],
  "atencion": ["local", "cita", "envios", "domicilio", "online"],
  "ciudad": "Ciudad",
  "barrio": "Barrio",
  "cobertura": "ciudad | central | pais",
  "envio": ["propio", "encomienda", "retiro", "no"],
  "horarios": { "lu": [{ "abre": "08:00", "cierra": "17:00" }], "sa": [{ "abre": "08:00", "cierra": "12:00" }] },
  "direccion": "Calle y número, con alguna referencia",
  "whatsapp": "0981 234 567",
  "pagos": ["efectivo", "transferencia", "tarjeta", "qr", "billetera"],
  "factura": true,
  "comoPedir": ["hasta 3 pasos cortos para hacer un pedido"],
  "desde": 2015,
  "instagram": "@usuario",
  "facebook": "link o usuario",
  "tiktok": "@usuario",
  "web": "https://...",
  "emailPublico": "el email del negocio, si quiere mostrarlo"
}
\`\`\`

Rubros posibles (usá el código de la izquierda): ${RUBROS_TEXTO}.
Días de los horarios: lu, ma, mi, ju, vi, sa, do. "cobertura" es "ciudad" si llego solo a mi ciudad, "central" si llego a Asunción y Central, "pais" si llego a todo el país. Los precios van en guaraníes, sin puntos.

¡Dale, empezá preguntándome!`

export interface LecturaIa {
  ficha: Partial<Ficha>
  /** Nombres de los campos que se cargaron ("el nombre", "los horarios"…). */
  cargados: string[]
  /** Nombres de los que vinieron pero no se pudieron usar. */
  descartados: string[]
}

/** Saca el objeto JSON de lo que pegó la persona: puede venir con texto o con ```json alrededor. */
export function extraerJson(texto: string): Record<string, unknown> | undefined {
  const bloque = texto.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ?? texto
  const inicio = bloque.indexOf('{')
  const fin = bloque.lastIndexOf('}')
  if (inicio < 0 || fin <= inicio) return undefined
  // Las comillas tipográficas que meten algunos celulares rompen el JSON.
  const crudo = bloque.slice(inicio, fin + 1).replace(/[“”]/g, '"')
  try {
    const v: unknown = JSON.parse(crudo)
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined
  } catch {
    return undefined
  }
}

function vacio(v: unknown): boolean {
  if (v === undefined || v === null) return true
  if (typeof v === 'string') return v.trim() === ''
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === 'object') return Object.keys(v).length === 0
  return false
}

/** Pasa lo que escribió la IA a la forma de la ficha. undefined si no se puede. */
function convertir(campo: Campo, v: unknown, todo: Record<string, unknown>): unknown {
  switch (campo) {
    case 'whatsapp': {
      const t = parsearTelefono(String(v))
      return t?.whatsapp ? t : undefined
    }
    case 'web':
      return limpiarUrl(String(v))
    case 'emailPublico':
      return limpiarEmail(String(v))
    case 'direccion':
      return typeof v === 'string' ? { texto: v.trim() } : v
    case 'cobertura':
      return typeof v === 'string' ? { tipo: v.trim().toLowerCase() } : v
    case 'desde':
      return typeof v === 'string' ? Number(v) : v
    case 'rubro':
      return typeof v === 'string' ? v.trim().toLowerCase() : v
    case 'rubrosSecundarios':
      return Array.isArray(v) ? v.filter((r) => r !== todo.rubro) : v
    default:
      return v
  }
}

/** Valida el campo; si es una lista con algunos ítems malos, se queda con los buenos. */
function validar(campo: Campo, v: unknown): unknown {
  const esquema = fichaSchema.shape[campo]
  const r = esquema.safeParse(v)
  if (r.success) return r.data
  if (!Array.isArray(v)) return undefined
  const buenos = v.filter((item) => esquema.safeParse([item]).success)
  while (buenos.length > 0 && !esquema.safeParse(buenos).success) buenos.pop()
  return buenos.length > 0 ? esquema.parse(buenos) : undefined
}

/** Lee la respuesta de la IA. undefined si no hay un JSON que se pueda leer. */
export function leerRespuestaIa(texto: string): LecturaIa | undefined {
  const datos = extraerJson(texto)
  if (!datos) return undefined
  const ficha: Record<string, unknown> = {}
  const cargados: string[] = []
  const descartados: string[] = []

  for (const campo of Object.keys(CAMPOS) as Campo[]) {
    if (campo === 'redes') continue
    const crudo = datos[campo]
    if (vacio(crudo)) continue
    const valor = validar(campo, convertir(campo, crudo, datos))
    if (valor === undefined) descartados.push(CAMPOS[campo])
    else {
      ficha[campo] = valor
      cargados.push(CAMPOS[campo])
    }
  }

  const conRed = REDES.filter((red) => !vacio(datos[red.clave]))
  const redes = conRed.flatMap((red) => {
    const url = urlDeRed(red, String(datos[red.clave]))
    return url ? [{ clave: red.clave, nombre: red.nombre, url }] : []
  })
  if (redes.length > 0) {
    ficha.redes = redes
    cargados.push(CAMPOS.redes)
  } else if (conRed.length > 0) descartados.push(CAMPOS.redes)

  return { ficha: ficha as Partial<Ficha>, cargados, descartados }
}

/** "el nombre, la ciudad y los horarios" */
export function enumerar(lista: string[]): string {
  if (lista.length <= 1) return lista.join('')
  return `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`
}
