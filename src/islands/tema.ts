/**
 * Botón del pie que prende y apaga el modo oscuro (D-052). El sitio arranca en claro;
 * la elección queda en localStorage.tema ('oscuro' o 'claro') y el script del <head>
 * de Base.astro la aplica antes de pintar. No va a la analítica.
 */
import { COLOR_PAPEL, COLOR_PAPEL_OSCURO } from '../styles/colores'

export type Tema = 'claro' | 'oscuro'

/** Pone el tema en <html> y en los meta color-scheme y theme-color. */
export function aplicarTema(tema: Tema, doc: Document = document): void {
  const raiz = doc.documentElement
  if (tema === 'oscuro') raiz.dataset.tema = 'oscuro'
  else delete raiz.dataset.tema
  const esquema = doc.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (esquema) esquema.content = tema === 'oscuro' ? 'dark' : 'light'
  const barra = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (barra) barra.content = tema === 'oscuro' ? COLOR_PAPEL_OSCURO : COLOR_PAPEL
}

/** Muestra el botón (sin JS queda oculto) y lo deja listo para cambiar de tema. */
export function iniciarTema(boton: HTMLButtonElement): void {
  // El emoji lo pone la isla: validate:build no deja emojis en el HTML de las fichas.
  const emoji = document.createElement('span')
  emoji.setAttribute('aria-hidden', 'true')
  boton.prepend(emoji)
  const texto = boton.querySelector<HTMLElement>('[data-tema-texto]')
  const pintar = () => {
    const oscuro = document.documentElement.dataset.tema === 'oscuro'
    boton.setAttribute('aria-pressed', String(oscuro))
    emoji.textContent = oscuro ? '☀️' : '🌙'
    if (texto) texto.textContent = oscuro ? 'Claro' : 'Oscuro'
  }
  boton.addEventListener('click', () => {
    const tema: Tema = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'
    aplicarTema(tema)
    try {
      localStorage.setItem('tema', tema)
    } catch {
      // Sin localStorage, el tema dura hasta cambiar de página.
    }
    pintar()
  })
  pintar()
  boton.hidden = false
}
