/**
 * Envío de la ficha. Turnstile se carga recién cuando la persona toca "Enviar para
 * revisión" (nunca al abrir la página) y solo se muestra si Cloudflare necesita que la
 * persona toque algo (appearance: interaction-only); casi siempre pasa sin verse.
 */

const SCRIPT_TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const ESPERA_MS = 120_000

interface Turnstile {
  render(
    el: HTMLElement,
    opciones: {
      sitekey: string
      size?: 'normal' | 'compact' | 'flexible'
      appearance?: 'always' | 'execute' | 'interaction-only'
      callback: (token: string) => void
      'error-callback': () => void
      'timeout-callback'?: () => void
    }
  ): string
  remove(id: string): void
}

let cargando: Promise<Turnstile> | undefined

function cargarTurnstile(): Promise<Turnstile> {
  const w = window as unknown as { turnstile?: Turnstile }
  if (w.turnstile) return Promise.resolve(w.turnstile)
  cargando ??= new Promise<Turnstile>((listo, fallo) => {
    const s = document.createElement('script')
    s.src = SCRIPT_TURNSTILE
    s.async = true
    // Si falla, se olvida la carga para que el próximo toque en "Enviar" pruebe de nuevo.
    const fallar = () => {
      cargando = undefined
      s.remove()
      fallo(new Error('turnstile'))
    }
    s.onload = () => (w.turnstile ? listo(w.turnstile) : fallar())
    s.onerror = fallar
    document.head.append(s)
  })
  return cargando
}

/** Pide un token nuevo a Turnstile. Cada envío usa uno distinto (se gastan al validarse). */
export async function pedirToken(sitekey: string, donde: HTMLElement): Promise<string> {
  const turnstile = await cargarTurnstile()
  const caja = document.createElement('div')
  donde.append(caja)
  return new Promise<string>((listo, fallo) => {
    let id = ''
    const terminar = (fn: () => void) => {
      clearTimeout(reloj)
      if (id) turnstile.remove(id)
      caja.remove()
      fn()
    }
    const reloj = setTimeout(() => terminar(() => fallo(new Error('turnstile'))), ESPERA_MS)
    id = turnstile.render(caja, {
      sitekey,
      size: 'flexible',
      appearance: 'interaction-only',
      callback: (token) => terminar(() => listo(token)),
      'error-callback': () => terminar(() => fallo(new Error('turnstile'))),
      'timeout-callback': () => terminar(() => fallo(new Error('turnstile')))
    })
  })
}

export const MSJ_SIN_VERIFICAR = 'No pudimos comprobar que sos una persona. Revisá tu conexión y tocá de nuevo.'
export const MSJ_SIN_LOGO = 'Volvé a subir el logo: no lo encontramos en este navegador.'
