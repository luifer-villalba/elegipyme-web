/**
 * Isla de /pedir-cambio: lee el slug de ?ficha=, pone el nombre de la pyme (de /slugs.json)
 * y manda el pedido a POST /api/pedidos con un token de Turnstile, como el alta.
 * El contacto viaja solo en el cuerpo del POST: nunca a la analítica ni al almacenamiento local.
 */
import { MAX_MENSAJE, MSJ_CONTACTO, MSJ_MENSAJE, MSJ_MOTIVO, SLUG_PEDIDO } from '../lib/pedidos/textos'
import { MSJ_SIN_VERIFICAR, pedirToken } from './formulario/enviar'

/** El mismo nombre que lee la Function (ENCABEZADO_TURNSTILE); no se importa para no traer código del servidor. */
const ENCABEZADO_TOKEN = 'cf-turnstile-response'
const MSJ_LIMITE = 'Mandaste muchos pedidos seguidos. Probá de nuevo en una hora.'
const MSJ_FALLO = 'No pudimos mandar tu pedido. Probá de nuevo en un rato.'

interface ErrorDeCampo {
  campo: string
  mensaje: string
}

/** El slug de ?ficha=, si tiene forma de slug. */
export function slugDeLaUrl(busqueda: string): string | undefined {
  const slug = new URLSearchParams(busqueda).get('ficha')?.trim().toLowerCase()
  return slug && SLUG_PEDIDO.test(slug) ? slug : undefined
}

/** El nombre de la pyme según /slugs.json; null si el slug no está; undefined si no se pudo leer. */
async function nombreDe(slug: string): Promise<string | null | undefined> {
  try {
    const r = await fetch('/slugs.json')
    if (!r.ok) return undefined
    const lista = (await r.json()) as { slug: string; nombre: string }[]
    return lista.find((s) => s.slug === slug)?.nombre ?? null
  } catch {
    return undefined
  }
}

export function iniciarPedidoCambio(): void {
  const form = document.querySelector<HTMLFormElement>('#pedido-cambio')
  if (!form) return
  const sitekey = form.dataset.sitekey ?? ''
  const campos = form.querySelector<HTMLFieldSetElement>('[data-campos]')
  const aviso = form.querySelector<HTMLElement>('[data-aviso]')
  const boton = form.querySelector<HTMLButtonElement>('[data-enviar]')
  const cajaTurnstile = form.querySelector<HTMLElement>('[data-turnstile]')
  const mensaje = form.querySelector<HTMLTextAreaElement>('#pedido-mensaje')
  const contacto = form.querySelector<HTMLInputElement>('#pedido-contacto')
  const listo = document.querySelector<HTMLElement>('[data-listo]')
  if (!campos || !aviso || !boton || !mensaje || !contacto) return

  const sinFicha = () => {
    campos.disabled = true
    document.querySelector<HTMLElement>('[data-sin-ficha]')?.removeAttribute('hidden')
  }
  const slug = slugDeLaUrl(location.search)
  if (!slug) {
    sinFicha()
    return
  }
  // El fieldset viene deshabilitado en el HTML: sin JS (o antes de que cargue la isla) no se
  // puede enviar, así el contacto nunca termina en la URL de un GET.
  campos.disabled = false
  void nombreDe(slug).then((nombre) => {
    if (nombre === null) return sinFicha()
    const lugar = document.querySelector<HTMLElement>('[data-nombre]')
    const fila = document.querySelector<HTMLElement>('[data-ficha]')
    if (nombre && lugar && fila) {
      lugar.textContent = nombre
      fila.hidden = false
    }
  })

  const errorDe = (campo: string) => document.getElementById(`error-pedido-${campo}`)
  const limpiar = () => {
    for (const p of form.querySelectorAll<HTMLElement>('[data-error]')) p.textContent = ''
    aviso.textContent = ''
  }
  const mostrar = (errores: ErrorDeCampo[]) => {
    for (const e of errores) {
      const lugar = errorDe(e.campo)
      if (lugar) lugar.textContent = e.mensaje
      else aviso.textContent = e.mensaje
    }
    const primero = errores.map((e) => document.getElementById(`pedido-${e.campo}`)).find(Boolean)
    const radio = errores.some((e) => e.campo === 'motivo')
      ? form.querySelector<HTMLInputElement>('[name="motivo"]')
      : null
    ;(radio ?? primero ?? boton).focus()
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    if (campos.disabled) return
    limpiar()
    const motivo = form.querySelector<HTMLInputElement>('[name="motivo"]:checked')?.value ?? ''
    const texto = mensaje.value.trim()
    const dato = contacto.value.trim()
    const errores: ErrorDeCampo[] = []
    if (!motivo) errores.push({ campo: 'motivo', mensaje: MSJ_MOTIVO })
    if (texto.length > MAX_MENSAJE) errores.push({ campo: 'mensaje', mensaje: MSJ_MENSAJE })
    if (!dato) errores.push({ campo: 'contacto', mensaje: MSJ_CONTACTO })
    if (errores.length) return mostrar(errores)

    boton.disabled = true
    try {
      let token: string
      try {
        token = await pedirToken(sitekey, cajaTurnstile ?? boton)
      } catch {
        aviso.textContent = MSJ_SIN_VERIFICAR
        return
      }
      const cuerpo = { slug, motivo, mensaje: texto || undefined, contacto: dato }
      const r = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'content-type': 'application/json', [ENCABEZADO_TOKEN]: token },
        body: JSON.stringify(cuerpo)
      })
      if (r.status === 201) {
        form.hidden = true
        document.querySelector<HTMLElement>('[data-ficha]')?.setAttribute('hidden', '')
        if (listo) {
          listo.hidden = false
          listo.focus()
        }
        return
      }
      const respuesta = (await r.json().catch(() => ({}))) as { errores?: ErrorDeCampo[] }
      if (r.status === 400 && respuesta.errores?.length) mostrar(respuesta.errores)
      else if (r.status === 403) aviso.textContent = MSJ_SIN_VERIFICAR
      else if (r.status === 429) aviso.textContent = MSJ_LIMITE
      else aviso.textContent = MSJ_FALLO
    } catch {
      aviso.textContent = MSJ_FALLO
    } finally {
      boton.disabled = false
    }
  })
}
