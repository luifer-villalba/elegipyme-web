/**
 * Paso 6, parte 1: los datos de quien carga. Nada de esto se publica, y por eso se
 * dibuja acá y no en el HTML: así las claves privadas no llegan nunca a dist/
 * (validate:build lo controla). Las claves viven solo en este archivo.
 */
import type { Borrador } from '../../lib/alta/formulario/borrador'
import type { Ficha } from '../../lib/ficha/esquema'
import { corregirTexto, leerWhatsapp } from '../../lib/alta/formulario/correcciones'
import { limpiarEmail } from '../../lib/ficha/limpieza'
import type { Pintable } from './controles'

type Privado = Borrador['privado']

export interface ContextoPrivado {
  privado: () => Privado
  /** La ficha, para saber si dijo que no da factura. */
  ficha: () => Partial<Ficha>
  poner: (clave: string, valor: unknown) => void
  cambio: (campo?: string) => void
  error: (campo: string, mensaje: string, tipo?: 'error' | 'aviso') => void
  validar: (campo: string) => void
}

export const TITULO_PRIVADOS = 'Esto no se publica. Es para escribirte si hace falta.'

// Cualquiera puede cargar una pyme, sea suya o no (T4). El valor del radio es texto: se guarda como boolean.
const DUENO = [
  ['si', 'Sí'],
  ['no', 'No, la conozco']
] as const
const CARGOS = [
  ['dueno', 'Dueño o dueña'],
  ['socio', 'Socio o socia'],
  ['encargado', 'Encargado o encargada'],
  ['familiar', 'Familiar que ayuda']
] as const
const SOCIA = [
  ['si', 'Sí'],
  ['no', 'No'],
  ['quiero', 'Quiero serlo']
] as const

const ETIQUETA = 'block font-bold'
const AYUDA = 'mt-1 text-sm text-secundario'
const ERROR = 'error mt-1 text-sm font-bold text-accion-texto'
const OPCION = 'opcion px-3 py-2'

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string>> = {},
  ...hijos: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) if (v !== undefined) n.setAttribute(k, v)
  n.append(...hijos)
  return n
}

const errorDe = (clave: string) => el('p', { class: ERROR, 'data-error': clave, id: `error-${clave}` })

function campoTexto(
  clave: string,
  etiqueta: string,
  opciones: {
    ayuda?: string
    tipo?: string
    max?: number
    autocomplete?: string
    modo?: string
    largo?: boolean
  } = {}
): HTMLElement {
  const describe = [opciones.ayuda ? `ayuda-${clave}` : '', `error-${clave}`].filter(Boolean).join(' ')
  const control = opciones.largo
    ? el('textarea', {
        id: `i-${clave}`,
        class: 'campo mt-1 min-h-28',
        maxlength: String(opciones.max ?? 80),
        'aria-describedby': describe
      })
    : el('input', {
        id: `i-${clave}`,
        class: 'campo mt-1',
        type: opciones.tipo ?? 'text',
        maxlength: String(opciones.max ?? 80),
        autocomplete: opciones.autocomplete,
        inputmode: opciones.modo,
        'aria-describedby': describe
      })
  return el(
    'div',
    { 'data-campo': clave },
    el('label', { for: `i-${clave}`, class: ETIQUETA }, etiqueta),
    ...(opciones.ayuda ? [el('p', { id: `ayuda-${clave}`, class: AYUDA }, opciones.ayuda)] : []),
    control,
    errorDe(clave)
  )
}

function radios(clave: string, leyenda: string, lista: readonly (readonly [string, string])[]): HTMLElement {
  return el(
    'fieldset',
    { 'data-campo': clave, 'aria-describedby': `error-${clave}` },
    el('legend', { class: ETIQUETA }, leyenda),
    el(
      'div',
      { class: 'mt-2 grid gap-2 sm:grid-cols-2' },
      ...lista.map(([valor, texto]) =>
        el(
          'label',
          { class: OPCION },
          el('input', { type: 'radio', name: clave, class: 'h-5 w-5', value: valor }),
          texto
        )
      )
    ),
    errorDe(clave)
  )
}

function casilla(clave: string, texto: string): HTMLElement {
  return el(
    'div',
    { 'data-campo': clave },
    el(
      'label',
      { class: `${OPCION} items-start` },
      el('input', {
        id: `i-${clave}`,
        type: 'checkbox',
        class: 'mt-0.5 h-5 w-5 shrink-0',
        'aria-describedby': `error-${clave}`
      }),
      texto
    ),
    errorDe(clave)
  )
}

/** Dibuja los datos privados en `contenedor` y las dos casillas finales en `casillas`. */
export function dibujarPrivados(contenedor: HTMLElement, casillasFinales?: HTMLElement): void {
  const mismo = el(
    'label',
    { class: `${OPCION} mt-2` },
    el('input', { type: 'checkbox', class: 'h-5 w-5', 'data-mismo-whatsapp': '' }),
    'Es el mismo de ventas'
  )
  const whatsapp = el(
    'div',
    { 'data-campo': 'contactoWhatsapp' },
    el('p', { class: ETIQUETA, id: 't-contacto-whatsapp' }, 'Tu WhatsApp'),
    mismo,
    el(
      'div',
      { 'data-otro-whatsapp': '', class: 'mt-2', hidden: '' },
      el('label', { for: 'i-contactoWhatsapp', class: 'block font-semibold' }, 'Tu número'),
      el('input', {
        id: 'i-contactoWhatsapp',
        class: 'campo mt-1',
        type: 'tel',
        inputmode: 'tel',
        autocomplete: 'tel',
        maxlength: '20',
        'aria-describedby': 'error-contactoWhatsapp'
      })
    ),
    errorDe('contactoWhatsapp')
  )
  contenedor.replaceChildren(
    el(
      'div',
      { class: 'grid gap-6 rounded-lg bg-gris p-4' },
      el('h3', { class: 'text-lg font-extrabold' }, TITULO_PRIVADOS),
      radios('esDueno', '¿Es tu negocio?', DUENO),
      campoTexto('contactoNombre', 'Tu nombre y apellido', { autocomplete: 'name' }),
      // Solo si dijo que el negocio es suyo.
      el('div', { 'data-cargo': '', hidden: '' }, radios('contactoCargo', '¿Qué sos en el negocio?', CARGOS)),
      whatsapp,
      campoTexto('contactoEmail', 'Tu email (opcional)', { tipo: 'email', autocomplete: 'email', max: 120 }),
      campoTexto('razonSocial', 'Razón social (opcional)', { max: 120 }),
      // Solo si en el paso 5 dijo que no da factura.
      el(
        'div',
        { 'data-motivo-factura': '', hidden: '' },
        campoTexto('motivoSinFactura', '¿Por qué no das factura?', {
          ayuda: 'Ejemplo: recién empiezo y todavía no tengo timbrado.',
          max: 200,
          largo: true
        })
      ),
      radios('esSocia', '¿La pyme es socia de Asomipymes?', SOCIA),
      el(
        'div',
        { 'data-numero-socia': '', hidden: '' },
        campoTexto('numeroSocia', 'Número o nombre de socia (opcional)', { max: 20 })
      ),
      campoTexto('comoSeEntero', '¿Cómo te enteraste de Entre Pymes? (opcional)', { max: 120 })
    )
  )
  casillasFinales?.replaceChildren(
    casilla('aceptaDatosReales', 'Los datos son reales y tengo permiso para usar el logo y las fotos.'),
    casilla('aceptaPublicacion', 'Acepto que publiquen la ficha en Entre Pymes cuando la aprueben.')
  )
}

export function iniciarPrivados(raiz: HTMLElement, ctx: ContextoPrivado): Pintable {
  const uno = <T extends Element = HTMLInputElement>(sel: string) => raiz.querySelector<T>(sel)
  const textos = ['contactoNombre', 'razonSocial', 'motivoSinFactura', 'numeroSocia', 'comoSeEntero'] as const
  const motivoFactura = uno<HTMLElement>('[data-motivo-factura]')

  for (const clave of textos) {
    const input = uno(`#i-${clave}`)
    input?.addEventListener('input', () => {
      ctx.poner(clave, input.value.trim() || undefined)
      ctx.cambio(clave)
    })
    input?.addEventListener('change', () => {
      const r = corregirTexto(input.value)
      if (r.valor !== input.value.trim()) {
        input.value = r.valor
        ctx.poner(clave, r.valor || undefined)
        ctx.cambio(clave)
      }
      ctx.validar(clave)
    })
  }

  const email = uno('#i-contactoEmail')
  email?.addEventListener('change', () => {
    const limpio = email.value.trim() ? limpiarEmail(email.value) : undefined
    if (limpio) email.value = limpio
    ctx.poner('contactoEmail', limpio)
    ctx.cambio('contactoEmail')
    if (email.value.trim() && !limpio) ctx.error('contactoEmail', 'Revisá el email.')
    else ctx.error('contactoEmail', '')
  })

  const mismo = uno('[data-mismo-whatsapp]')
  const otro = uno<HTMLElement>('[data-otro-whatsapp]')
  const numero = uno('#i-contactoWhatsapp')
  function leerNumero(marcar: boolean): void {
    const valor = numero?.value ?? ''
    const r = valor.trim() ? leerWhatsapp(valor) : undefined
    ctx.poner('contactoWhatsapp', r?.ok ? r.valor : undefined)
    if (marcar) ctx.error('contactoWhatsapp', r && !r.ok ? r.mensaje : '')
  }
  mismo?.addEventListener('change', () => {
    ctx.poner('mismoWhatsapp', mismo.checked)
    if (otro) otro.hidden = mismo.checked
    if (mismo.checked) ctx.poner('contactoWhatsapp', undefined)
    else leerNumero(false)
    ctx.error('contactoWhatsapp', '')
    ctx.cambio('contactoWhatsapp')
  })
  numero?.addEventListener('input', () => {
    leerNumero(false)
    ctx.cambio('contactoWhatsapp')
  })
  numero?.addEventListener('change', () => leerNumero(true))

  const numeroSocia = uno<HTMLElement>('[data-numero-socia]')
  const cargo = uno<HTMLElement>('[data-cargo]')
  // "Quiero serlo" solo tiene sentido para quien es del negocio.
  const quiero = uno<HTMLInputElement>('input[name="esSocia"][value="quiero"]')?.closest('label')
  function mostrarSegunDueno(esDueno: boolean | undefined): void {
    if (cargo) cargo.hidden = esDueno !== true
    if (quiero) quiero.hidden = esDueno === false
  }
  for (const r of raiz.querySelectorAll<HTMLInputElement>('input[name="esDueno"]')) {
    r.addEventListener('change', () => {
      const esDueno = r.value === 'si'
      ctx.poner('esDueno', esDueno)
      if (!esDueno) {
        ctx.poner('contactoCargo', undefined)
        for (const c of raiz.querySelectorAll<HTMLInputElement>('input[name="contactoCargo"]')) c.checked = false
        if (ctx.privado().esSocia === 'quiero') {
          ctx.poner('esSocia', undefined)
          for (const c of raiz.querySelectorAll<HTMLInputElement>('input[name="esSocia"]')) c.checked = false
        }
      }
      mostrarSegunDueno(esDueno)
      ctx.error('esDueno', '')
      ctx.cambio('esDueno')
    })
  }
  for (const clave of ['contactoCargo', 'esSocia'] as const) {
    for (const r of raiz.querySelectorAll<HTMLInputElement>(`input[name="${clave}"]`)) {
      r.addEventListener('change', () => {
        ctx.poner(clave, r.value)
        if (clave === 'esSocia' && numeroSocia) numeroSocia.hidden = r.value !== 'si'
        ctx.error(clave, '')
        ctx.cambio(clave)
      })
    }
  }

  for (const clave of ['aceptaDatosReales', 'aceptaPublicacion'] as const) {
    const c = uno(`#i-${clave}`)
    c?.addEventListener('change', () => {
      ctx.poner(clave, c.checked ? true : undefined)
      ctx.error(clave, '')
      ctx.cambio(clave)
    })
  }

  const api: Pintable = {
    pintar() {
      const p = ctx.privado()
      // Lo más común es que el WhatsApp de quien carga sea el de ventas: arranca marcado.
      if (p.mismoWhatsapp === undefined && !p.contactoWhatsapp) ctx.poner('mismoWhatsapp', true)
      const v = ctx.privado()
      for (const clave of textos) {
        const input = uno(`#i-${clave}`)
        if (input) input.value = (v[clave] as string | undefined) ?? ''
      }
      if (email) email.value = v.contactoEmail ?? ''
      if (mismo) mismo.checked = v.mismoWhatsapp === true
      if (otro) otro.hidden = v.mismoWhatsapp === true
      if (numero) numero.value = v.mismoWhatsapp ? '' : (v.contactoWhatsapp?.mostrar ?? '')
      for (const clave of ['contactoCargo', 'esSocia'] as const) {
        for (const r of raiz.querySelectorAll<HTMLInputElement>(`input[name="${clave}"]`))
          r.checked = r.value === v[clave]
      }
      if (numeroSocia) numeroSocia.hidden = v.esSocia !== 'si'
      for (const r of raiz.querySelectorAll<HTMLInputElement>('input[name="esDueno"]'))
        r.checked = typeof v.esDueno === 'boolean' && r.value === (v.esDueno ? 'si' : 'no')
      mostrarSegunDueno(v.esDueno)
      if (motivoFactura) motivoFactura.hidden = ctx.ficha().factura !== false
      for (const clave of ['aceptaDatosReales', 'aceptaPublicacion'] as const) {
        const c = uno(`#i-${clave}`)
        if (c) c.checked = v[clave] === true
      }
    }
  }
  // Arranca pintado, así la casilla "Es el mismo de ventas" y el número quedan en el mismo estado.
  api.pintar()
  return api
}
