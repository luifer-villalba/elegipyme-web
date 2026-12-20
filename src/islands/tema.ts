/**
 * Botón del pie que prende y apaga el modo oscuro (D-052). El sitio arranca en claro;
 * la elección queda en localStorage.tema ('oscuro' o 'claro') y el script del <head>
 * de Base.astro la aplica antes de pintar. No va a la analítica.
 */
import { COLOR_FONDO_CLARO, COLOR_PAPEL_OSCURO } from '../styles/colores'

export type Tema = 'claro' | 'oscuro'

/** Pone el tema en <html> y en los meta color-scheme y theme-color. */
export function aplicarTema(tema: Tema, doc: Document = document): void {
  const raiz = doc.documentElement
  if (tema === 'oscuro') raiz.dataset.tema = 'oscuro'
  else delete raiz.dataset.tema
  const esquema = doc.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (esquema) esquema.content = tema === 'oscuro' ? 'dark' : 'light'
  const barra = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (barra) barra.content = tema === 'oscuro' ? COLOR_PAPEL_OSCURO : COLOR_FONDO_CLARO
}

/** Muestra el botón (sin JS queda oculto) y lo deja listo para cambiar de tema. */
export function iniciarTema(boton: HTMLButtonElement): void {
  const texto = boton.querySelector<HTMLElement>('[data-tema-texto]')
  const pintar = () => {
    const oscuro = document.documentElement.dataset.tema === 'oscuro'
    // El texto dice la acción (sin aria-pressed, que en el lector de pantalla se contradice con un nombre que cambia).
    if (texto) texto.textContent = oscuro ? 'Usar modo claro' : 'Usar modo oscuro'
  }
  // Vuelve a leer la elección: al volver con "atrás" (bfcache) no corre el script del <head>,
  // y otra pestaña pudo cambiarla.
  const releer = () => {
    let guardado: string | null = null
    try {
      guardado = localStorage.getItem('tema')
    } catch {
      // Sin localStorage queda el tema que ya tiene la página.
      return
    }
    aplicarTema(guardado === 'oscuro' ? 'oscuro' : 'claro')
    pintar()
  }
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) releer()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === 'tema') releer()
  })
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
