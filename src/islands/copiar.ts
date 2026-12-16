/** Botón Copiar del link corto. Si el navegador no deja copiar, selecciona el texto. */
export function iniciarCopiar(raiz: HTMLElement): void {
  const boton = raiz.querySelector<HTMLButtonElement>('[data-copiar]')
  const campo = raiz.querySelector<HTMLElement>('[data-link]')
  const estado = raiz.querySelector<HTMLElement>('[data-copiar-estado]')
  const texto = raiz.querySelector<HTMLElement>('[data-copiar-texto]')
  if (!boton || !campo) return
  boton.addEventListener('click', async () => {
    const link = campo.dataset.link ?? campo.textContent ?? ''
    try {
      await navigator.clipboard.writeText(link)
      if (texto) texto.textContent = 'Copiado'
      if (estado) estado.textContent = 'Link copiado. Pegalo donde quieras compartirlo.'
      setTimeout(() => {
        if (texto) texto.textContent = 'Copiar'
      }, 2500)
    } catch (error) {
      const rango = document.createRange()
      rango.selectNodeContents(campo)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(rango)
      if (estado) estado.textContent = 'No se pudo copiar solo: el link quedó seleccionado para que lo copies.'
      console.warn('[copiar]', error)
    }
  })
}
