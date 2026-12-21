/**
 * "Que te ayude tu IA a completar" (paso 0): copiar el prompt, pegar o subir lo que
 * devolvió la IA y cargarlo en el borrador. Es opcional: quien no usa IA ni lo abre.
 */
import { enumerar, type LecturaIa, leerRespuestaIa, PROMPT_IA } from '../../lib/alta/formulario/desde-ia'

export function iniciarIa(raiz: HTMLElement, alCargar: (lectura: LecturaIa) => void): void {
  const copiar = raiz.querySelector<HTMLButtonElement>('[data-ia-copiar]')
  const copiado = raiz.querySelector<HTMLElement>('[data-ia-copiado]')
  const prompt = raiz.querySelector<HTMLTextAreaElement>('[data-ia-prompt]')
  const respuesta = raiz.querySelector<HTMLTextAreaElement>('[data-ia-respuesta]')
  const archivo = raiz.querySelector<HTMLInputElement>('[data-ia-archivo]')
  const cargar = raiz.querySelector<HTMLButtonElement>('[data-ia-cargar]')
  const estado = raiz.querySelector<HTMLElement>('[data-ia-estado]')
  if (!copiar || !respuesta || !cargar || !estado) return
  if (prompt) prompt.value = PROMPT_IA

  copiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROMPT_IA)
      if (copiado) copiado.textContent = 'Copiado. Ahora pegalo en tu IA.'
    } catch {
      // Sin permiso para copiar: se muestra el texto seleccionado para copiarlo a mano.
      if (prompt) {
        prompt.hidden = false
        prompt.select()
      }
      if (copiado) copiado.textContent = 'No se pudo copiar solo: seleccioná el texto y copialo.'
    }
  })

  archivo?.addEventListener('change', async () => {
    const f = archivo.files?.[0]
    if (!f) return
    respuesta.value = f.size > 200_000 ? '' : await f.text()
    cargar.click()
  })

  cargar.addEventListener('click', () => {
    const lectura = leerRespuestaIa(respuesta.value)
    if (!lectura || lectura.cargados.length === 0) {
      estado.textContent =
        'No encontramos tus datos en ese texto. Pedile a tu IA: "dame todo en el bloque JSON" y pegá su respuesta.'
      return
    }
    alCargar(lectura)
    const n = lectura.cargados.length
    let texto = `Listo: cargamos ${n} ${n === 1 ? 'dato' : 'datos'}. Tocá Empezar para revisarlos.`
    if (lectura.descartados.length > 0)
      texto += ` No pudimos usar ${enumerar(lectura.descartados)}: los completás vos en el formulario.`
    estado.textContent = texto
  })
}
