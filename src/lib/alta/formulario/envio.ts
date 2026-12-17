import type { ErrorDeCampo } from '../recibir'
import { armarFicha, armarPrivado, type Borrador } from './borrador'

/** El mismo nombre que lee la Function (ENCABEZADO_TURNSTILE de recibir.ts, que no se importa acá para no traer código del servidor). */
const ENCABEZADO_TOKEN = 'cf-turnstile-response'

export type Resultado = { ok: true; id: string } | { ok: false; mensaje: string; errores: ErrorDeCampo[] }

const MSJ_RED = 'No se pudo enviar. Tocá de nuevo.'
const MSJ_REVISA = 'Revisá lo marcado.'
const MSJ_LIMITE = 'Mandaste varias fichas en la última hora. Probá de nuevo más tarde.'
const MSJ_CERRADO = 'Todavía no estamos recibiendo fichas por acá. Probá más tarde.'

const EXTENSIONES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

function archivo(b: Blob, nombre: string): File {
  return new File([b], `${nombre}.${EXTENSIONES[b.type] ?? 'bin'}`, { type: b.type })
}

/** Arma lo que manda el formulario: ficha y privado en JSON, el logo y las fotos como archivos. */
export function armarFormulario(b: Borrador, logo: Blob, fotos: Blob[]): FormData {
  const ficha = armarFicha(b, { logo: false, fotos: 0 })
  if (fotos.length) ficha.fotos = fotos.map((_, i) => (b.pies[i] ? { pie: b.pies[i] } : {}))
  const form = new FormData()
  form.set('ficha', JSON.stringify(ficha))
  form.set('privado', JSON.stringify(armarPrivado(b)))
  form.set('logo', archivo(logo, 'logo'))
  fotos.forEach((f, i) => {
    form.append('fotos', archivo(f, `foto-${i + 1}`))
  })
  return form
}

function erroresDe(cuerpo: unknown): ErrorDeCampo[] {
  if (typeof cuerpo !== 'object' || cuerpo === null) return []
  const e = (cuerpo as { errores?: unknown }).errores
  if (!Array.isArray(e)) return []
  return e.filter(
    (x): x is ErrorDeCampo =>
      typeof x === 'object' && x !== null && typeof x.campo === 'string' && typeof x.mensaje === 'string'
  )
}

/** Traduce la respuesta de /api/solicitudes a lo que se le muestra a la persona. */
export function leerRespuesta(estado: number, cuerpo: unknown): Resultado {
  const fallo = (mensaje: string, errores: ErrorDeCampo[] = []): Resultado => ({ ok: false, mensaje, errores })
  if (estado === 201) {
    const id = (cuerpo as { id?: unknown } | null)?.id
    return typeof id === 'string' ? { ok: true, id } : fallo(MSJ_RED)
  }
  if (estado === 400) return fallo(MSJ_REVISA, erroresDe(cuerpo))
  if (estado === 413) {
    const errores = erroresDe(cuerpo)
    return fallo(errores[0]?.mensaje ?? MSJ_RED, errores)
  }
  if (estado === 429) return fallo(MSJ_LIMITE)
  if (estado === 503) return fallo(MSJ_CERRADO)
  return fallo(MSJ_RED)
}

/** Manda la ficha. Nunca tira: si la red se cae, devuelve el mensaje para tocar de nuevo. */
export async function enviarFicha(f: typeof fetch, form: FormData, token: string): Promise<Resultado> {
  try {
    const res = await f('/api/solicitudes', { method: 'POST', body: form, headers: { [ENCABEZADO_TOKEN]: token } })
    let cuerpo: unknown
    try {
      cuerpo = await res.json()
    } catch {
      cuerpo = undefined
    }
    return leerRespuesta(res.status, cuerpo)
  } catch {
    return leerRespuesta(0, undefined)
  }
}
