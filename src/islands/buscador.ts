/**
 * Isla de /buscar. El motor (Orama) y el índice se cargan con import() y
 * fetch recién cuando la persona escribe, o al entrar con ?q=.
 */
import { cancelarBusquedaPendiente, registrarBusquedaSinResultados } from '../lib/analitica'
import type { DocBusqueda } from '../lib/busqueda/campos'
import { cuentaMarcas, filtrar, type Marca, opcionesLlega } from '../lib/busqueda/filtros'
import type { Respuesta } from '../lib/busqueda/motor'
import { iniciarAhoraTarjetas } from './ahora'
import { cargarMotor } from './motor-compartido'
import { esc, fraseBusquedaHtml, tarjetaHtml } from './tarjeta-html'

export function iniciarBusqueda(raiz: HTMLElement): void {
  const form = raiz.querySelector<HTMLFormElement>('[data-buscador]')
  const input = form?.querySelector<HTMLInputElement>('input[name="q"]')
  const q = (s: string) => raiz.querySelector<HTMLElement>(s)
  const elEstado = q('[data-estado]')
  const elAviso = q('[data-aviso]')
  const elResultados = q('[data-resultados]')
  const elRelacionados = q('[data-relacionados]')
  const elListaRel = q('[data-lista-relacionados]')
  const elSin = q('[data-sin-resultados]')
  const elSugerencias = q('[data-sugerencias]')
  const elListaSug = q('[data-lista-sugerencias]')
  const elPedido = q('[data-pedido]')
  const elFiltros = q('[data-filtros]')
  // Rubros y búsquedas para empezar: se ven solo mientras no se buscó nada.
  const elVacia = q('[data-busqueda-vacia]')
  const selRubro = raiz.querySelector<HTMLSelectElement>('[data-filtro="rubro"]')
  const selCiudad = raiz.querySelector<HTMLSelectElement>('[data-filtro="ciudad"]')
  const botonesMarca = [...raiz.querySelectorAll<HTMLButtonElement>('[data-marca]')]
  const mensaje = raiz.dataset.mensaje ?? ''
  if (!form || !input || !elEstado || !elResultados) return

  let ultima: { consulta: string; r: Respuesta } | undefined
  let motorListo: Awaited<ReturnType<typeof cargarMotor>> | undefined

  const tarjeta = (id: string, terminos: string[], titulo: 'h2' | 'h3') => {
    const d = motorListo?.motor.documento(id)
    if (!d || !motorListo) return ''
    return `<li>${tarjetaHtml(
      {
        slug: d.id,
        nombre: d.nombre,
        rubro: d.rubroSlug,
        rubroNombre: d.rubro,
        contenido: {
          productos: d.productos,
          masProductos: d.masProductos ?? 0,
          lineas: d.lineas,
          ...(d.horarios && { horarios: d.horarios })
        },
        textoHtml: fraseBusquedaHtml(d, terminos, motorListo.resaltar) ?? '',
        portada: d.portada,
        whatsapp: d.whatsapp || undefined,
        logo: d.logo || undefined,
        iniciales: d.iniciales,
        avatar: d.avatar,
        socia: d.socia
      },
      { mensaje, origen: 'busqueda', titulo, termino: ultima?.consulta }
    )}</li>`
  }

  const opciones = (sel: HTMLSelectElement | null, todos: string, valores: Map<string, number>) => {
    if (!sel) return
    const actual = sel.value
    const lista = [...valores].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
    sel.innerHTML =
      `<option value="">${todos}</option>` +
      lista.map(([v, n]) => `<option value="${esc(v)}">${esc(v)} (${n})</option>`).join('')
    sel.value = valores.has(actual) ? actual : ''
  }

  const pintar = () => {
    if (!ultima || !motorListo) return
    const { consulta, r } = ultima
    const docs = r.resultados
      .map((h) => motorListo?.motor.documento(h.id))
      .filter((d): d is DocBusqueda => d !== undefined)

    // Filtros: solo los rubros, ciudades y marcas que aparecen en los resultados (EP-062).
    const rubros = new Map<string, number>()
    for (const d of docs) if (d.rubro) rubros.set(d.rubro, (rubros.get(d.rubro) ?? 0) + 1)
    opciones(selRubro, 'Todos', rubros)
    opciones(selCiudad, 'Todas', opcionesLlega(docs))
    const cuenta = cuentaMarcas(docs)
    const marcas = new Set<Marca>()
    for (const b of botonesMarca) {
      const clave = b.dataset.marca as Marca
      b.hidden = cuenta[clave] === 0
      if (b.hidden) b.setAttribute('aria-pressed', 'false')
      else b.textContent = `${b.dataset.texto} (${cuenta[clave]})`
      if (b.getAttribute('aria-pressed') === 'true') marcas.add(clave)
    }
    if (elFiltros) elFiltros.hidden = docs.length < 2
    const filtrados = filtrar(docs, { rubro: selRubro?.value, ciudad: selCiudad?.value, marcas })

    const n = filtrados.length
    elEstado.textContent =
      docs.length === 0
        ? `Ninguna pyme tiene “${consulta}” en su ficha.`
        : `${n === 1 ? '1 pyme' : `${n} pymes`} para “${r.correccion ?? consulta}”${n < docs.length ? ` (de ${docs.length})` : ''}.`
    const avisos: string[] = []
    if (r.correccion) avisos.push(`No encontramos “${consulta}”: te mostramos resultados para “${r.correccion}”.`)
    if (r.parcial) avisos.push('Ninguna pyme tiene todas las palabras: te mostramos las que tienen casi todas.')
    if (elAviso) {
      elAviso.textContent = avisos.join(' ')
      elAviso.hidden = avisos.length === 0
    }

    elResultados.innerHTML = filtrados.map((d) => tarjeta(d.id, r.resaltar, 'h2')).join('')
    iniciarAhoraTarjetas(elResultados)

    if (elRelacionados && elListaRel) {
      elListaRel.innerHTML = r.relacionados.map((h) => tarjeta(h.id, [], 'h3')).join('')
      iniciarAhoraTarjetas(elListaRel)
      elRelacionados.hidden = r.relacionados.length === 0
    }

    const sinResultados = docs.length === 0
    if (elSin) elSin.hidden = !sinResultados
    if (elSugerencias && elListaSug) {
      elListaSug.innerHTML = r.sugerencias
        .map((s) => `<li><a class="chip" href="/buscar?q=${encodeURIComponent(s)}">${esc(s)}</a></li>`)
        .join('')
      elSugerencias.hidden = !sinResultados || r.sugerencias.length === 0
    }
    if (elPedido) elPedido.hidden = !sinResultados && docs.length > 3
    if (sinResultados) registrarBusquedaSinResultados(consulta)
    else cancelarBusquedaPendiente()
  }

  const buscar = async (consulta: string) => {
    const limpia = consulta.trim()
    const url = new URL(location.href)
    if (limpia) url.searchParams.set('q', limpia)
    else url.searchParams.delete('q')
    history.replaceState(null, '', url)
    if (elVacia) elVacia.hidden = Boolean(limpia)
    if (!limpia) {
      ultima = undefined
      elEstado.textContent = ''
      elResultados.innerHTML = ''
      for (const el of [elRelacionados, elSin, elPedido, elFiltros, elAviso]) if (el) el.hidden = true
      cancelarBusquedaPendiente()
      return
    }
    if (!motorListo) elEstado.textContent = 'Buscando…'
    try {
      motorListo = await cargarMotor()
    } catch (error) {
      elEstado.textContent = 'No se pudo cargar el buscador. Revisá tu conexión y probá de nuevo.'
      console.error('[buscador]', error)
      return
    }
    // Si mientras cargaba la persona siguió escribiendo, gana lo último.
    if (input.value.trim() !== limpia) return
    ultima = { consulta: limpia, r: motorListo.motor.buscar(limpia) }
    pintar()
  }

  // Precarga: el motor se baja apenas la persona llega al campo.
  input.addEventListener('focus', () => void cargarMotor().catch(() => {}), { once: true })

  let espera: ReturnType<typeof setTimeout> | undefined
  input.addEventListener('input', () => {
    clearTimeout(espera)
    espera = setTimeout(() => buscar(input.value), 200)
  })
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    clearTimeout(espera)
    buscar(input.value)
    input.blur()
  })
  selRubro?.addEventListener('change', pintar)
  selCiudad?.addEventListener('change', pintar)
  for (const b of botonesMarca)
    b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))
      pintar()
    })

  const inicial = new URL(location.href).searchParams.get('q') ?? ''
  if (inicial) {
    input.value = inicial
    buscar(inicial)
  } else {
    input.focus()
  }
}
