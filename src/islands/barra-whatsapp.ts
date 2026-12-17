/** Muestra la barra de WhatsApp de abajo cuando el botón grande quedó arriba, fuera de pantalla. */
export function iniciarBarraWhatsApp(): void {
  const barra = document.querySelector<HTMLElement>('[data-barra-whatsapp]')
  const principal = document.querySelector('[data-wa-principal]')
  if (!barra || !principal || !('IntersectionObserver' in window)) return
  new IntersectionObserver(([e]) => {
    barra.hidden = e.isIntersecting || e.boundingClientRect.top > 0
  }).observe(principal)
}
