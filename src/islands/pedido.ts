/** "Armá tu pedido": con cada casilla marcada, rearma el mensaje y el link de WhatsApp. */
import { linkWhatsApp, mensajePedido } from '../lib/ficha/pedido'

export function iniciarPedido(raiz: HTMLElement): void {
  const numero = raiz.dataset.numero
  const mensaje = raiz.querySelector<HTMLElement>('[data-mensaje]')
  const boton = raiz.querySelector<HTMLAnchorElement>('[data-wa-pedido]')
  const casillas = [...raiz.querySelectorAll<HTMLInputElement>('[data-item]')]
  if (!numero || !mensaje || !boton) return
  const armar = () => {
    const texto = mensajePedido(casillas.filter((c) => c.checked).map((c) => c.value))
    mensaje.textContent = texto
    boton.href = linkWhatsApp(numero, texto)
  }
  raiz.addEventListener('change', armar)
  // Al volver atrás, el navegador puede dejar casillas marcadas: el mensaje arranca igual a ellas.
  armar()
}
