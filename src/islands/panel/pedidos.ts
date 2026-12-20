/**
 * Los pedidos de cambio o baja en el panel: la lista (de /api/admin/pedidos) y "Marcar atendido".
 * "Abrir ficha" usa el mismo data-abrir que la cola: lo atiende index.ts.
 * Si no hay pedidos (o la tabla todavía no existe), la sección queda oculta.
 */
import { type FilaPedido, pedidoHtml } from '../../lib/pedidos/vista-panel'
import { llamar } from './api'

/** `enLista`: si se ve la lista (no una ficha abierta); con una ficha abierta la sección no se muestra. */
export function armarPedidos(
  seccion: HTMLElement,
  avisar: (texto: string) => void,
  enLista: () => boolean
): () => Promise<void> {
  const lista = seccion.querySelector<HTMLElement>('[data-lista-pedidos]')

  async function cargar(): Promise<void> {
    const r = await llamar<{ pedidos: FilaPedido[] }>('/api/admin/pedidos')
    if (!r.ok) avisar(r.cuerpo.error ?? 'No se pudieron cargar los pedidos.')
    const pedidos = r.ok ? (r.cuerpo.pedidos ?? []) : []
    if (lista) lista.innerHTML = pedidos.map(pedidoHtml).join('')
    seccion.hidden = pedidos.length === 0 || !enLista()
  }

  lista?.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-atender]')
    if (!b?.dataset.atender) return
    b.disabled = true
    const r = await llamar(`/api/admin/pedidos/${encodeURIComponent(b.dataset.atender)}`, { accion: 'atendido' })
    b.disabled = false
    avisar(r.ok ? 'Listo: el pedido quedó atendido.' : (r.cuerpo.error ?? 'No se pudo marcar el pedido.'))
    await cargar()
  })

  return cargar
}
