/**
 * La pantalla de revisión de una ficha: vista previa, chequeos, privados, acciones y edición.
 * Todo dato pasa por esc() o textContent.
 */
import { vistaPreviaHtml } from '../../lib/alta/formulario/vista-previa'
import { aplicarEdicion, CAMPOS_EDITABLES, valorEnFormulario } from '../../lib/alta/panel/edicion'
import { type Accion, type Estado, puede } from '../../lib/alta/panel/estados'
import { linkEscribirle, mensajeParaPyme, type Sitio } from '../../lib/alta/panel/mensajes'
import { ETIQUETA_ESTADO, fechaCorta, filasPrivados, textosChequeos } from '../../lib/alta/panel/vista-panel'
import { llamar } from './api'

interface Evento {
  quien: string
  accion: string
  detalle: { motivo?: string; nota?: string } | null
  cuando: string
}
export interface Detalle {
  id: string
  estado: Estado
  slug: string | null
  socia: boolean
  verificada: boolean
  pendiente: boolean
  datos: Record<string, unknown>
  privado: Record<string, unknown> | null
  chequeos: unknown
  eventos: Evento[]
}

const ACCIONES_TEXTO: Record<string, string> = {
  recibida: 'Llegó',
  aprobar: 'Aprobada',
  'aprobar-socia': 'Aprobada con sello de socia',
  verificar: 'Marcada verificada',
  'quitar-verificada': 'Sin marca de verificada',
  correccion: 'Pidió corrección',
  rechazar: 'Rechazada',
  editar: 'Editada'
}

const $ = <T extends Element = HTMLElement>(raiz: ParentNode, sel: string) => raiz.querySelector<T & Element>(sel)

export interface Revision {
  abrir(id: string): Promise<void>
}

export function armarRevision(
  raiz: HTMLElement,
  sitio: Sitio,
  avisar: (texto: string) => void,
  alCambiar: () => void
): Revision {
  let actual: Detalle | undefined
  // Cada abrir() numera su pedido: si la dueña ya pasó a otra ficha, la respuesta vieja se descarta.
  let pedido = 0
  let ocupada = false
  const contenido = $(raiz, '[data-revision-contenido]')

  /** Mientras corre una acción no se puede mandar otra (evita el doble clic y el 409). */
  function trabando(si: boolean): void {
    ocupada = si
    raiz.setAttribute('aria-busy', String(si))
    const sel = '[data-accion], [data-verificada], [data-form-motivo] button, [data-form-editar] button'
    for (const el of raiz.querySelectorAll<HTMLButtonElement | HTMLInputElement>(sel)) el.disabled = si
  }

  function pintar(d: Detalle): void {
    actual = d
    const nombre = typeof d.datos.nombre === 'string' ? d.datos.nombre : d.id
    const titulo = $(raiz, '[data-revision-titulo]')
    if (titulo) titulo.textContent = nombre
    const estado = $(raiz, '[data-revision-estado]')
    if (estado)
      estado.textContent = [
        ETIQUETA_ESTADO[d.estado],
        d.socia ? 'Socia' : '',
        d.pendiente ? 'Pendiente de publicar' : '',
        d.slug ? `/${d.slug}` : ''
      ]
        .filter(Boolean)
        .join(' · ')

    const vista = $(raiz, '[data-vista]')
    if (vista) {
      const fotos = Array.isArray(d.datos.fotos) ? (d.datos.fotos as { url: string; pie?: string }[]) : []
      const logo = typeof d.datos.logo === 'string' ? d.datos.logo : undefined
      vista.innerHTML = vistaPreviaHtml(d.datos, { logo, fotos })
    }

    const chequeos = $(raiz, '[data-chequeos]')
    if (chequeos) {
      chequeos.replaceChildren(
        ...textosChequeos(d.chequeos).map((c) => {
          const li = document.createElement('li')
          li.textContent = c.texto
          if (c.alerta) li.className = 'font-bold text-accion-texto'
          return li
        })
      )
    }

    const dl = $(raiz, '[data-privados]')
    const filas = filasPrivados(d.privado)
    if (dl) {
      dl.replaceChildren(
        ...filas.map((f) => {
          const div = document.createElement('div')
          const dt = document.createElement('dt')
          dt.className = 'text-sm font-bold text-secundario'
          dt.textContent = f.dt
          const dd = document.createElement('dd')
          dd.textContent = f.dd
          div.append(dt, dd)
          return div
        })
      )
    }
    const wa = filas.find((f) => f.whatsapp)?.whatsapp
    const escribirle = $<HTMLAnchorElement>(raiz, '[data-escribirle]')
    if (escribirle) {
      escribirle.hidden = !wa
      if (wa) {
        const motivoDe = d.estado === 'rechazada' ? 'rechazar' : 'correccion'
        const ultimo = [...d.eventos].reverse().find((e) => e.accion === motivoDe)
        const mensaje = mensajeParaPyme(
          {
            contacto: typeof d.privado?.contactoNombre === 'string' ? d.privado.contactoNombre : undefined,
            negocio: nombre,
            estado: d.estado,
            slug: d.slug,
            pendiente: d.pendiente,
            motivo: ultimo?.detalle?.motivo,
            nota: ultimo?.detalle?.nota
          },
          sitio
        )
        escribirle.href = linkEscribirle(wa, mensaje)
      }
    }

    const verificada = $<HTMLInputElement>(raiz, '[data-verificada]')
    if (verificada) verificada.checked = d.verificada
    // Solo se ofrece lo que el estado permite (el servidor igual lo controla).
    for (const b of raiz.querySelectorAll<HTMLButtonElement>('[data-accion]'))
      b.hidden = !puede(d.estado, b.dataset.accion as Accion)
    for (const det of raiz.querySelectorAll<HTMLDetailsElement>('[data-motivo-de]')) {
      det.hidden = !puede(d.estado, det.dataset.motivoDe as Accion)
      det.open = false
    }

    const form = $<HTMLFormElement>(raiz, '[data-form-editar]')
    if (form) {
      for (const c of CAMPOS_EDITABLES) {
        const campo = form.elements.namedItem(c.clave) as HTMLInputElement | HTMLTextAreaElement | null
        if (campo) campo.value = valorEnFormulario(d.datos, c)
      }
      $(form, '[data-errores-editar]')?.replaceChildren()
    }

    const eventos = $(raiz, '[data-eventos]')
    if (eventos) {
      eventos.replaceChildren(
        ...d.eventos.map((e) => {
          const li = document.createElement('li')
          const extra = [e.detalle?.motivo, e.detalle?.nota].filter(Boolean).join(': ')
          li.textContent = [fechaCorta(e.cuando), ACCIONES_TEXTO[e.accion] ?? e.accion, e.quien, extra]
            .filter(Boolean)
            .join(' · ')
          return li
        })
      )
    }
  }

  async function abrir(id: string, recargar = false): Promise<void> {
    const n = ++pedido
    if (!recargar) {
      // Nada de la ficha anterior queda a la vista ni a mano de un botón.
      actual = undefined
      if (contenido) contenido.hidden = true
      const titulo = $(raiz, '[data-revision-titulo]')
      if (titulo) titulo.textContent = 'Abriendo la ficha.'
      const estado = $(raiz, '[data-revision-estado]')
      if (estado) estado.textContent = ''
    }
    const r = await llamar<{ ficha: Detalle }>(`/api/admin/fichas/${encodeURIComponent(id)}`)
    if (n !== pedido) return
    if (!r.ok) {
      const titulo = $(raiz, '[data-revision-titulo]')
      if (titulo && !recargar) titulo.textContent = 'No se pudo abrir la ficha.'
      return avisar(r.cuerpo.error ?? 'No se pudo abrir la ficha.')
    }
    pintar(r.cuerpo.ficha)
    if (contenido) contenido.hidden = false
  }

  async function accion(nombre: string, extra: object = {}, lista?: HTMLElement | null): Promise<boolean> {
    if (!actual || ocupada) return false
    trabando(true)
    const r = await llamar(`/api/admin/fichas/${encodeURIComponent(actual.id)}`, { accion: nombre, ...extra })
    trabando(false)
    lista?.replaceChildren()
    if (!r.ok) {
      const errores = r.cuerpo.errores ?? []
      if (lista && errores.length > 0) {
        lista.replaceChildren(
          ...errores.map((e) => {
            const li = document.createElement('li')
            li.textContent = `${e.campo}: ${e.mensaje}`
            return li
          })
        )
        lista.tabIndex = -1
        lista.focus()
        avisar(r.cuerpo.error ?? 'Revisá lo marcado en el formulario.')
      } else {
        const texto = errores.map((e) => `${e.campo}: ${e.mensaje}`).join(' · ')
        avisar([r.cuerpo.error ?? 'No se pudo guardar.', texto].filter(Boolean).join(' '))
      }
      return false
    }
    avisar('Listo.')
    await abrir(actual.id, true)
    alCambiar()
    return true
  }

  for (const b of raiz.querySelectorAll<HTMLButtonElement>('[data-accion]')) {
    b.addEventListener('click', () => void accion(b.dataset.accion ?? ''))
  }
  $<HTMLInputElement>(raiz, '[data-verificada]')?.addEventListener('change', (e) => {
    const casilla = e.target as HTMLInputElement
    void accion(casilla.checked ? 'verificar' : 'quitar-verificada').then((ok) => {
      if (!ok) casilla.checked = !casilla.checked
    })
  })
  for (const f of raiz.querySelectorAll<HTMLFormElement>('[data-form-motivo]')) {
    f.addEventListener('submit', (e) => {
      e.preventDefault()
      const datos = new FormData(f)
      void accion(f.dataset.formMotivo ?? '', {
        motivo: String(datos.get('motivo') ?? ''),
        nota: String(datos.get('nota') ?? '').trim() || undefined
      }).then((ok) => ok && f.reset())
    })
  }
  const editar = $<HTMLFormElement>(raiz, '[data-form-editar]')
  editar?.addEventListener('submit', (e) => {
    e.preventDefault()
    if (!actual) return
    const valores: Record<string, string> = {}
    for (const [k, v] of new FormData(editar)) valores[k] = String(v)
    void accion(
      'editar',
      { datos: aplicarEdicion(actual.datos, valores) },
      $<HTMLElement>(raiz, '[data-errores-editar]')
    )
  })

  return { abrir }
}
