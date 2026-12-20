/**
 * Isla del panel /admin: la cola con filtros, el aviso de "Pendiente de publicar" con Publicar ahora,
 * los pedidos de cambio o baja (pedidos.ts) y la revisión de cada ficha (revision.ts). La ficha abierta va en el hash (#ficha=<id>),
 * así el botón atrás del celular vuelve a la lista.
 */
import { consultaFiltro, type FilaPanel, type Filtro, FILTROS, filaHtml } from '../../lib/alta/panel/vista-panel'
import { llamar } from './api'
import { armarPedidos } from './pedidos'
import { armarRevision } from './revision'

export function iniciarPanel(): void {
  const raiz = document.querySelector<HTMLElement>('[data-panel]')
  if (!raiz) return
  const sitio = { nombre: raiz.dataset.sitioNombre ?? '', url: raiz.dataset.sitioUrl ?? '' }
  const aviso = raiz.querySelector<HTMLElement>('[data-aviso]')
  const cola = raiz.querySelector<HTMLElement>('[data-cola]')
  const revision = raiz.querySelector<HTMLElement>('[data-revision]')
  const lista = raiz.querySelector<HTMLElement>('[data-lista]')
  const vacia = raiz.querySelector<HTMLElement>('[data-cola-vacia]')
  const pendientes = raiz.querySelector<HTMLElement>('[data-pendientes]')
  const seccionPedidos = raiz.querySelector<HTMLElement>('[data-pedidos]')
  let filtro: Filtro = FILTROS[0].clave

  function avisar(texto: string): void {
    if (!aviso) return
    aviso.textContent = texto
    aviso.hidden = !texto
  }

  async function cargarCola(): Promise<void> {
    const r = await llamar<{ fichas: FilaPanel[] }>(`/api/admin/fichas?${consultaFiltro(filtro)}`)
    if (!r.ok) return avisar(r.cuerpo.error ?? 'No se pudo cargar la lista.')
    const fichas = r.cuerpo.fichas ?? []
    if (lista) lista.innerHTML = fichas.map(filaHtml).join('')
    if (vacia) vacia.hidden = fichas.length > 0
  }

  async function cargarPendientes(): Promise<void> {
    const r = await llamar<{ fichas: FilaPanel[] }>('/api/admin/fichas?pendiente=1')
    const n = r.ok ? (r.cuerpo.fichas?.length ?? 0) : 0
    if (!pendientes) return
    pendientes.hidden = n === 0
    const texto = pendientes.querySelector('[data-pendientes-texto]')
    if (texto)
      texto.textContent =
        (n === 1 ? 'Hay 1 ficha con cambios sin publicar.' : `Hay ${n} fichas con cambios sin publicar.`) +
        ' Si aprobás varias seguidas, se juntan: tocá Publicar ahora cuando termines.'
  }

  const fichaAbierta = () => new URLSearchParams(location.hash.slice(1)).get('ficha')
  const cargarPedidos = seccionPedidos ? armarPedidos(seccionPedidos, avisar, () => !fichaAbierta()) : async () => {}
  const refrescar = () => Promise.all([cargarCola(), cargarPendientes(), cargarPedidos()])
  const rev = revision ? armarRevision(revision, sitio, avisar, () => void refrescar()) : undefined

  let abrióDesdeLista = false
  function mostrar(): void {
    const id = fichaAbierta()
    if (!id) abrióDesdeLista = false
    if (cola) cola.hidden = Boolean(id)
    // Al abrir una ficha se oculta; al volver, cargarPedidos la muestra si hay pedidos.
    if (seccionPedidos && id) seccionPedidos.hidden = true
    if (revision) revision.hidden = !id
    avisar('')
    if (id) void rev?.abrir(id).then(() => revision?.querySelector<HTMLElement>('h2')?.focus())
    else void refrescar()
    scrollTo(0, 0)
  }

  for (const b of raiz.querySelectorAll<HTMLButtonElement>('[data-filtro]')) {
    b.addEventListener('click', () => {
      filtro = b.dataset.filtro as Filtro
      for (const x of raiz.querySelectorAll('[data-filtro]')) x.setAttribute('aria-pressed', String(x === b))
      void cargarCola()
    })
  }
  // La cola y "Abrir ficha" de los pedidos abren la revisión igual.
  for (const contenedor of [lista, seccionPedidos]) {
    contenedor?.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-abrir]')
      if (!b?.dataset.abrir) return
      abrióDesdeLista = true
      location.hash = `ficha=${encodeURIComponent(b.dataset.abrir)}`
    })
  }
  raiz.querySelector('[data-volver]')?.addEventListener('click', () => {
    // history.back() solo si se llegó desde la lista; con un link directo a #ficha=… volvería fuera del panel.
    if (abrióDesdeLista && location.hash) history.back()
    else location.hash = ''
  })
  raiz.querySelector<HTMLButtonElement>('[data-reintentar]')?.addEventListener('click', async (e) => {
    const b = e.currentTarget as HTMLButtonElement
    b.disabled = true
    const r = await llamar('/api/admin/publicar', {})
    b.disabled = false
    avisar(r.ok ? 'Listo: se está publicando. Tarda unos minutos.' : (r.cuerpo.error ?? 'No se pudo publicar.'))
    await cargarPendientes()
  })
  revision?.querySelector('h2')?.setAttribute('tabindex', '-1')

  addEventListener('hashchange', mostrar)
  mostrar()
}
