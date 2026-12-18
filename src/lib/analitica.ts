/**
 * Eventos de analítica. Cloudflare Web Analytics solo cuenta visitas; los
 * eventos (clics a WhatsApp, búsquedas sin resultado) van por Cloudflare
 * Zaraz con zaraz.track(). Si Zaraz no está activo, no se manda nada.
 *
 * Nunca viaja nada personal: ni el texto del mensaje ni datos del visitante.
 */
declare global {
  interface Window {
    zaraz?: { track: (evento: string, datos?: Record<string, string | number | undefined>) => void }
  }
}

export function registrarEvento(evento: string, datos: Record<string, string | number | undefined> = {}): void {
  window.zaraz?.track(evento, datos)
}

/** Tope del término: alguien que pega una frase entera hizo una búsqueda real, se corta y no se descarta. */
export const LARGO_MAXIMO_TERMINO = 100

/** El término como se manda a la analítica: sin espacios de más y cortado a 100 caracteres. */
export const cortarTermino = (termino: string): string => termino.trim().slice(0, LARGO_MAXIMO_TERMINO)
/** Se espera a que la persona deje de escribir: así "col", "cole"… no cuentan como búsquedas sin resultado. */
export const ESPERA_BUSQUEDA_MS = 1500

let espera: ReturnType<typeof setTimeout> | undefined

export function registrarBusquedaSinResultados(termino: string): void {
  clearTimeout(espera)
  espera = setTimeout(() => {
    registrarEvento('busqueda_sin_resultados', { termino: cortarTermino(termino) })
  }, ESPERA_BUSQUEDA_MS)
}

export function cancelarBusquedaPendiente(): void {
  clearTimeout(espera)
}
