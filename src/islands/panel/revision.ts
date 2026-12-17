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
          if (c.alerta) li.className = 'font-bold text-accion'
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
        const ultimo = [...d.eventos].reverse().find((e) => e.accion === 'correccion')
        const mensaje = mensajeParaPyme(
          {
            contacto: typeof d.privado?.contactoNombre === 'string' ? d.privado.contactoNombre : undefined,
            negocio: nombre,
            estado: d.estado,
            slug: d.slug,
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

  async function abrir(id: string): Promise<void> {
    const r = await llamar<{ ficha: Detalle }>(`/api/admin/fichas/${encodeURIComponent(id)}`)
    if (!r.ok) return avisar(r.cuerpo.error ?? 'No se pudo abrir la ficha.')
    pintar(r.cuerpo.ficha)
  }

  async function accion(nombre: string, extra: object = {}): Promise<boolean> {
    if (!actual) return false
    const r = await llamar(`/api/admin/fichas/${encodeURIComponent(actual.id)}`, { accion: nombre, ...extra })
    if (!r.ok) {
      const errores = r.cuerpo.errores?.map((e) => `${e.campo}: ${e.mensaje}`).join(' · ')
      avisar([r.cuerpo.error ?? 'No se pudo guardar.', errores].filter(Boolean).join(' '))
      return false
    }
    avisar('Listo.')
    await abrir(actual.id)
    alCambiar()
    return true
  }

  for (const b of raiz.querySelectorAll<HTMLButtonElement>('[data-accion]')) {
    b.addEventListener('click', () => void accion(b.dataset.accion ?? ''))
  }
  $<HTMLInputElement>(raiz, '[data-verificada]')?.addEventListener('change', (e) => {
    void accion((e.target as HTMLInputElement).checked ? 'verificar' : 'quitar-verificada')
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
    void accion('editar', { datos: aplicarEdicion(actual.datos, valores) })
  })

  return { abrir }
}
