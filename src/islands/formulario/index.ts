/**
 * Isla del formulario /sumate/cargar. Muestra un paso a la vez, valida al salir de
 * cada campo y al tocar "Seguir", guarda el borrador en este navegador y arma la
 * vista previa. El logo y las fotos van aparte, en la caja de imágenes (IndexedDB).
 */
import {
  type Almacen,
  abrirCajaImagenes,
  borrarBorrador,
  type CajaImagenes,
  guardarBorrador,
  leerBorrador
} from '../../lib/alta/formulario/guardado'
import {
  armarFicha,
  borradorVacio,
  type Borrador,
  fichaConDatos,
  type Imagenes
} from '../../lib/alta/formulario/borrador'
import { corregirTexto } from '../../lib/alta/formulario/correcciones'
import { armarFormulario, enviarFicha } from '../../lib/alta/formulario/envio'
import { textoFin } from '../../lib/alta/formulario/fin'
import { partesHechas, sugerencias, TEXTO_PARTES } from '../../lib/alta/formulario/partes'
import { erroresDelPaso, PASOS, pasoDelCampo, primero as campoDelError } from '../../lib/alta/formulario/pasos'
import { type ImagenesVista, vistaPreviaHtml } from '../../lib/alta/formulario/vista-previa'
import { RUBROS } from '../../data/rubros'
import type { Ficha } from '../../lib/ficha/esquema'
import { avisoDelPaso, preciosDeFilas, sumarEtiquetas, textoQuedan, textoReanudar } from './campos'
import { iniciarContacto } from './contacto'
import { CLASE_ETIQUETA, CLASE_QUITAR, type Contexto } from './controles'
import { iniciarDonde } from './donde'
import { MSJ_SIN_LOGO, MSJ_SIN_VERIFICAR, pedirToken } from './enviar'
import { iniciarFotos } from './fotos'
import { iniciarIa } from './ia'
import { cajaEnMemoria } from './imagenes'
import { iniciarLogo } from './logo'
import { dibujarPrivados, iniciarPrivados } from './privados'

type Opcion = NonNullable<Ficha['vendeA']>[number]
const LISTAS = { productos: { max: 12, largo: 40 }, busca: { max: 5, largo: 60 } } as const
type ClaveLista = keyof typeof LISTAS
const TEXTOS = { nombre: 80, frase: 90, descripcion: 600 } as const
type ClaveTexto = keyof typeof TEXTOS

const raiz = (campo: string): string => campo.split('.')[0]

/** La caja abre en segundo plano; mientras tanto, cada pedido la espera. Sin IndexedDB, en memoria. */
function cajaSegura(): CajaImagenes {
  let idb: IDBFactory | undefined
  try {
    idb = window.indexedDB
  } catch {
    idb = undefined
  }
  const lista = abrirCajaImagenes(idb).then((c) => c ?? cajaEnMemoria())
  return {
    poner: async (clave, blob) => (await lista).poner(clave, blob),
    sacar: async (clave) => (await lista).sacar(clave),
    quitar: async (clave) => (await lista).quitar(clave),
    vaciar: async () => (await lista).vaciar()
  }
}

function almacenSeguro(): Almacen | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

export function iniciar(): void {
  const form = document.querySelector<HTMLFormElement>('#formulario')
  if (!form) return
  // El HTML trae los campos deshabilitados: sin la isla no se puede enviar nada.
  const campos = form.querySelector<HTMLFieldSetElement>('[data-campos]')
  if (campos) campos.disabled = false
  const datos = form.dataset
  const almacen = almacenSeguro()
  const imagenes: Imagenes = { logo: false, fotos: 0 }
  const vistaImagenes: ImagenesVista = { fotos: [] }
  const caja = cajaSegura()
  let b: Borrador = borradorVacio()
  let actual = '0'
  let ultimoSello = ''
  /** Después de enviar no se vuelve a guardar nada en este navegador. */
  let enviada = false

  const uno = <T extends Element = HTMLElement>(sel: string, desde: ParentNode = form): T | null =>
    desde.querySelector<T>(sel)
  const todos = <T extends Element = HTMLElement>(sel: string, desde: ParentNode = form): T[] => [
    ...desde.querySelectorAll<T>(sel)
  ]
  const poner = (clave: string, valor: unknown): void => {
    const f = b.ficha as Record<string, unknown>
    if (valor === undefined || valor === '' || (Array.isArray(valor) && valor.length === 0)) delete f[clave]
    else f[clave] = valor
  }

  // ---------- errores ----------
  const conError = new Set<string>()
  function mostrarError(campo: string, mensaje: string, tipo: 'error' | 'aviso' = 'error'): void {
    const p = uno(`[data-error="${campo}"]`)
    if (!p) return
    p.textContent = mensaje
    p.classList.toggle('text-accion-texto', tipo === 'error')
    p.classList.toggle('text-texto', tipo === 'aviso')
    const invalido = tipo === 'error' && mensaje !== ''
    for (const control of todos(`[data-campo="${campo}"] input, [data-campo="${campo}"] textarea`)) {
      if (invalido) control.setAttribute('aria-invalid', 'true')
      else control.removeAttribute('aria-invalid')
    }
    if (invalido) conError.add(campo)
    else conError.delete(campo)
  }
  function erroresDe(paso: number): ReturnType<typeof erroresDelPaso> {
    return erroresDelPaso(paso, b, imagenes)
  }
  function validarCampo(campo: string): void {
    const paso = Number(actual)
    const e = erroresDe(paso).find((x) => raiz(x.campo) === campo)
    mostrarError(campo, e?.mensaje ?? '')
  }

  // ---------- guardado y vista previa ----------
  const sello = document.querySelector<HTMLElement>('[data-guardado]')
  const vista = document.querySelector<HTMLElement>('#vista-previa')
  const vistaDialogo = document.querySelector<HTMLElement>('[data-vista-dialogo]')
  let reloj: ReturnType<typeof setTimeout> | undefined

  function datosVista(): Record<string, unknown> {
    const f: Record<string, unknown> = { ...b.ficha }
    const precios = (b.ficha.precios ?? []).filter((p) => p.que && p.desde)
    if (precios.length) f.precios = precios
    else delete f.precios
    return f
  }
  function pintarVista(): void {
    const html = vistaPreviaHtml(datosVista(), vistaImagenes)
    if (vista) vista.innerHTML = html
    if (vistaDialogo) vistaDialogo.innerHTML = html
    if (actual === '6') pintarRevision(html)
  }
  function cambio(campo?: string): void {
    if (campo && conError.has(campo)) validarCampo(campo)
    // El aviso de arriba del botón se va cuando el paso ya no tiene nada que corregir.
    const aviso = uno(`[data-paso="${actual}"] [data-aviso]`)
    if (aviso?.textContent && erroresDe(Number(actual)).length === 0) aviso.textContent = ''
    if (enviada) return
    const n = Number(actual)
    if (n >= 1 && n <= 6) b.paso = n
    const hora = guardarBorrador(almacen, b, new Date())
    if (hora && sello && hora !== ultimoSello) {
      ultimoSello = hora
      sello.textContent = `Guardado ${hora}`
    }
    clearTimeout(reloj)
    reloj = setTimeout(pintarVista, 150)
  }

  // ---------- navegación ----------
  const secciones = todos('[data-paso]')
  const progreso = uno('[data-progreso]')
  const progresoTexto = uno('[data-progreso-texto]')
  const barra = uno('[data-progreso-barra]')

  function mostrar(paso: string, enfocar = true): void {
    actual = paso
    // El motivo de no dar factura sale o se esconde según lo que eligió en el paso 5.
    if (paso === '6') privados?.pintar()
    for (const s of secciones) s.hidden = s.dataset.paso !== paso
    const n = Number(paso)
    const enPasos = n >= 1 && n <= 6
    if (progreso) progreso.hidden = !enPasos
    if (progresoTexto && enPasos) progresoTexto.textContent = `Paso ${n} de 6: ${PASOS[n - 1].titulo}`
    if (enPasos) barra?.style.setProperty('--avance', String(n / 6))
    if (enPasos && b.paso !== n) {
      b.paso = n
      if (fichaConDatos(b.ficha)) guardarBorrador(almacen, b, new Date())
    }
    // Si arranca sin elegir en el aviso de reanudar, empieza de cero: se borra el borrador viejo con sus imágenes.
    const avisoReanudar = document.querySelector<HTMLElement>('[data-reanudar]')
    if (paso !== '0' && avisoReanudar && !avisoReanudar.hidden) {
      avisoReanudar.hidden = true
      borrarBorrador(almacen)
      void caja.vaciar().catch(() => undefined)
    }
    if (paso === '6') pintarRevision()
    if (!enfocar) return
    window.scrollTo({ top: 0 })
    uno(`[data-paso="${paso}"] [tabindex="-1"]`)?.focus()
  }

  function enfocarCampo(campo: string): void {
    const caja = uno(`[data-campo="${campo}"]`)
    if (!caja) return
    if (caja instanceof HTMLDetailsElement) caja.open = true
    const control = uno<HTMLElement>('input, textarea, button[aria-pressed]', caja)
    control?.focus()
    caja.scrollIntoView({ block: 'center' })
  }

  function seguir(): void {
    const n = Number(actual)
    const aviso = uno(`[data-paso="${actual}"] [data-aviso]`)
    const errores = erroresDe(n)
    for (const e of errores) mostrarError(raiz(e.campo), e.mensaje)
    if (aviso) aviso.textContent = avisoDelPaso(errores)
    if (errores.length) {
      enfocarCampo(raiz(errores[0].campo))
      return
    }
    if (n >= 1 && n < 6) mostrar(String(n + 1))
  }

  /** "Enviar para revisión": revisa todos los pasos y lleva al primero que tenga algo para corregir. */
  function revisarParaEnviar(): boolean {
    const n = primerPasoConErrores()
    if (n === undefined) return true
    if (String(n) !== actual) mostrar(String(n), false)
    seguir()
    return false
  }

  form.addEventListener('submit', (e) => e.preventDefault())
  form.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!boton) return
    if (boton.dataset.ir !== undefined) mostrar(boton.dataset.ir)
    else if (boton.hasAttribute('data-sig')) seguir()
    else if (boton.dataset.irPaso) {
      mostrar(boton.dataset.irPaso, false)
      enfocarCampo(boton.dataset.irCampo ?? '')
    } else if (boton.hasAttribute('data-enviar')) void enviar(boton)
  })

  // ---------- envío ----------
  let enviando = false
  async function enviar(boton: HTMLButtonElement): Promise<void> {
    if (enviando || !revisarParaEnviar()) return
    const aviso = uno('[data-paso="6"] [data-aviso]')
    const decir = (texto: string): void => {
      if (aviso) aviso.textContent = texto
    }
    const blobLogo = logo?.blob()
    if (!blobLogo) {
      mostrar('3', false)
      mostrarError('logo', MSJ_SIN_LOGO)
      enfocarCampo('logo')
      return
    }
    enviando = true
    const texto = boton.textContent
    boton.disabled = true
    boton.textContent = 'Enviando…'
    decir('')
    try {
      const sitekey = datos.sitekey ?? ''
      let token = ''
      if (sitekey) {
        try {
          token = await pedirToken(sitekey, uno('[data-turnstile]') ?? boton)
        } catch {
          decir(MSJ_SIN_VERIFICAR)
          return
        }
      }
      const r = await enviarFicha(fetch.bind(window), armarFormulario(b, blobLogo, fotos?.blobs() ?? []), token)
      if (r.ok) {
        terminar()
        return
      }
      // El servidor rechazó un dato: se lleva a la persona al paso de ese dato, marcado.
      const conPaso = r.errores.find((e) => pasoDelCampo(e.campo) !== undefined)
      if (!conPaso) {
        decir(r.mensaje)
        return
      }
      for (const e of r.errores) mostrarError(campoDelError(e.campo), e.mensaje)
      const paso = String(pasoDelCampo(conPaso.campo))
      mostrar(paso, false)
      const avisoPaso = uno(`[data-paso="${paso}"] [data-aviso]`)
      if (avisoPaso) avisoPaso.textContent = r.mensaje
      enfocarCampo(campoDelError(conPaso.campo))
    } finally {
      enviando = false
      boton.disabled = false
      boton.textContent = texto
    }
  }

  /** Ficha recibida: se muestra qué pasa ahora y se borra todo lo guardado en este navegador. */
  function terminar(): void {
    const fin = textoFin(b, datos.sitio ?? '')
    const avisoFin = uno('[data-fin-aviso]')
    const link = uno('[data-fin-link]')
    if (avisoFin) avisoFin.textContent = fin.aviso
    if (link) {
      link.textContent = fin.link
      link.parentElement?.toggleAttribute('hidden', !fin.link)
    }
    enviada = true
    borrarBorrador(almacen)
    void caja.vaciar().catch(() => undefined)
    mostrar('fin')
  }

  // ---------- textos (nombre, frase, descripción) ----------
  for (const clave of Object.keys(TEXTOS) as ClaveTexto[]) {
    const input = uno<HTMLInputElement | HTMLTextAreaElement>(`#i-${clave}`)
    const cuenta = uno(`[data-cuenta="${clave}"]`)
    if (!input) continue
    const contar = (): void => {
      if (cuenta) cuenta.textContent = input.value ? textoQuedan(input.value, TEXTOS[clave]) : ''
    }
    input.addEventListener('input', () => {
      poner(clave, input.value.trim() ? input.value : undefined)
      contar()
      cambio(clave)
    })
    input.addEventListener('change', () => {
      const c = corregirTexto(input.value)
      input.value = c.valor
      poner(clave, c.valor || undefined)
      contar()
      cambio(clave)
      validarCampo(clave)
      if (c.aviso && !conError.has(clave)) mostrarError(clave, c.aviso, 'aviso')
    })
  }

  // ---------- rubro y rubros de más ----------
  const botonesRubro = todos<HTMLButtonElement>('[data-rubro]')
  const botonesSecundario = todos<HTMLButtonElement>('[data-rubro-secundario]')
  function pintarRubros(): void {
    for (const x of botonesRubro) x.setAttribute('aria-pressed', String(x.dataset.rubro === b.ficha.rubro))
    const sec = b.ficha.rubrosSecundarios ?? []
    for (const x of botonesSecundario)
      x.setAttribute('aria-pressed', String(sec.includes(x.dataset.rubroSecundario ?? '')))
  }
  for (const boton of botonesRubro) {
    boton.addEventListener('click', () => {
      const slug = boton.dataset.rubro ?? ''
      poner('rubro', slug)
      poner(
        'rubrosSecundarios',
        (b.ficha.rubrosSecundarios ?? []).filter((r) => r !== slug)
      )
      pintarRubros()
      mostrarError('rubro', '')
      cambio('rubrosSecundarios')
    })
  }
  for (const boton of botonesSecundario) {
    boton.addEventListener('click', () => {
      const slug = boton.dataset.rubroSecundario ?? ''
      const sec = [...(b.ficha.rubrosSecundarios ?? [])]
      if (sec.includes(slug)) sec.splice(sec.indexOf(slug), 1)
      else if (slug === b.ficha.rubro) return mostrarError('rubrosSecundarios', 'Ya es tu rubro principal.')
      else if (sec.length >= 2)
        return mostrarError('rubrosSecundarios', 'Como mucho 2 rubros más. Sacá uno para sumar otro.')
      else sec.push(slug)
      poner('rubrosSecundarios', sec)
      pintarRubros()
      mostrarError('rubrosSecundarios', '')
      cambio()
    })
  }

  // ---------- etiquetas (productos y lo que busca) ----------
  function pintarLista(clave: ClaveLista): void {
    const ul = uno(`[data-lista="${clave}"]`)
    if (!ul) return
    ul.replaceChildren(
      ...(b.ficha[clave] ?? []).map((valor, i) => {
        const li = document.createElement('li')
        li.className = CLASE_ETIQUETA
        const texto = document.createElement('span')
        texto.textContent = valor
        const sacar = document.createElement('button')
        sacar.type = 'button'
        sacar.className = CLASE_QUITAR
        sacar.textContent = '×'
        sacar.setAttribute('aria-label', `Sacar ${valor}`)
        sacar.addEventListener('click', () => {
          const lista = [...(b.ficha[clave] ?? [])]
          lista.splice(i, 1)
          poner(clave, lista)
          pintarLista(clave)
          cambio(clave)
          uno<HTMLInputElement>(`[data-etiquetas="${clave}"]`)?.focus()
        })
        li.append(texto, sacar)
        return li
      })
    )
  }
  for (const clave of Object.keys(LISTAS) as ClaveLista[]) {
    const input = uno<HTMLInputElement>(`[data-etiquetas="${clave}"]`)
    if (!input) continue
    const agregar = (): void => {
      if (!input.value.trim()) return
      const { max, largo } = LISTAS[clave]
      const r = sumarEtiquetas(b.ficha[clave] ?? [], input.value, max, largo)
      poner(clave, r.lista)
      input.value = ''
      pintarLista(clave)
      cambio(clave)
      if (r.aviso) mostrarError(clave, r.aviso)
    }
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault()
        agregar()
      }
    })
    input.addEventListener('blur', agregar)
    uno(`[data-agregar="${clave}"]`)?.addEventListener('click', () => {
      agregar()
      input.focus()
    })
  }

  // ---------- le vendo a ----------
  const casillas = todos<HTMLInputElement>('[data-vende-a]')
  for (const c of casillas) {
    c.addEventListener('change', () => {
      poner(
        'vendeA',
        casillas.filter((x) => x.checked).map((x) => x.value as Opcion)
      )
      cambio('vendeA')
    })
  }

  // ---------- precios ----------
  const filasPrecio = todos('[data-precio]')
  const leerFilas = (): { que: string; desde: string }[] =>
    filasPrecio.map((fila) => ({
      que: uno<HTMLInputElement>('[data-precio-que]', fila)?.value ?? '',
      desde: uno<HTMLInputElement>('[data-precio-desde]', fila)?.value ?? ''
    }))
  for (const input of todos<HTMLInputElement>('[data-precio-que], [data-precio-desde]')) {
    input.addEventListener('input', () => {
      poner('precios', preciosDeFilas(leerFilas()))
      cambio('precios')
    })
  }

  // ---------- paso 3: logo y fotos ----------
  const paso3 = uno('[data-paso="3"]')
  const logo = paso3
    ? iniciarLogo(
        paso3,
        caja,
        () => ({
          nombre: b.ficha.nombre ?? '',
          rubro: RUBROS.find((r) => r.slug === b.ficha.rubro)?.nombre ?? ''
        }),
        (url, error) => {
          if (error) return mostrarError('logo', error)
          imagenes.logo = Boolean(url)
          vistaImagenes.logo = url
          mostrarError('logo', '')
          cambio('logo')
        }
      )
    : undefined
  const fotos = paso3
    ? iniciarFotos(
        paso3,
        caja,
        {
          leer: () => b.pies,
          poner: (p) => {
            b.pies = p
          }
        },
        (lista, aviso) => {
          imagenes.fotos = lista.length
          vistaImagenes.fotos = lista
          cambio('fotos')
          mostrarError('fotos', aviso ?? '')
        }
      )
    : undefined

  // ---------- pasos 4 y 5: dónde y cuándo, contacto y cobro ----------
  const ctx: Contexto = { ficha: () => b.ficha, poner, cambio, error: mostrarError, validar: validarCampo }
  const paso4 = uno('[data-paso="4"]')
  const paso5 = uno('[data-paso="5"]')
  const donde = paso4 ? iniciarDonde(paso4, ctx) : undefined
  const contacto = paso5 ? iniciarContacto(paso5, ctx) : undefined

  // ---------- paso 6: tus datos (se dibujan acá, no están en el HTML) y la revisión ----------
  const ponerPrivado = (clave: string, valor: unknown): void => {
    const p = b.privado as Record<string, unknown>
    if (valor === undefined || valor === '') delete p[clave]
    else p[clave] = valor
  }
  const paso6 = uno('[data-paso="6"]')
  const contenedorPrivados = uno('[data-privados]')
  if (contenedorPrivados) dibujarPrivados(contenedorPrivados, uno('[data-casillas]') ?? undefined)
  const privados = paso6
    ? iniciarPrivados(paso6, {
        privado: () => b.privado,
        ficha: () => b.ficha,
        poner: ponerPrivado,
        cambio,
        error: mostrarError,
        validar: validarCampo
      })
    : undefined

  function pintarRevision(html = vistaPreviaHtml(datosVista(), vistaImagenes)): void {
    const ficha = armarFicha(b, imagenes)
    const partes = uno('[data-partes]')
    if (partes) partes.textContent = TEXTO_PARTES(partesHechas(ficha, imagenes.fotos).hechas)
    const lista = uno('[data-lista-sugerencias]')
    const bloque = uno('[data-sugerencias]')
    const sug = sugerencias(ficha, imagenes.fotos)
    if (lista) {
      lista.replaceChildren(
        ...sug.map((s) => {
          const li = document.createElement('li')
          li.className = 'tarjeta flex flex-wrap items-center justify-between gap-2 px-3 py-2'
          const texto = document.createElement('span')
          texto.textContent = s.texto
          const boton = document.createElement('button')
          boton.type = 'button'
          boton.className = 'boton boton-secundario'
          boton.textContent = 'Agregar ahora'
          boton.dataset.irCampo = s.campo
          boton.dataset.irPaso = String(s.paso)
          li.append(texto, boton)
          return li
        })
      )
    }
    if (bloque) bloque.hidden = sug.length === 0
    const grande = uno('[data-vista-revision]')
    if (grande) grande.innerHTML = html
  }

  /** El primer paso con algo para corregir, o undefined si está todo. */
  function primerPasoConErrores(): number | undefined {
    for (let n = 1; n <= 6; n++) if (erroresDe(n).length) return n
    return undefined
  }

  // ---------- volcar un borrador en los campos ----------
  function pintarCampos(): void {
    for (const clave of Object.keys(TEXTOS) as ClaveTexto[]) {
      const input = uno<HTMLInputElement | HTMLTextAreaElement>(`#i-${clave}`)
      if (!input) continue
      input.value = (b.ficha[clave] as string | undefined) ?? ''
      input.dispatchEvent(new Event('input'))
    }
    pintarRubros()
    for (const clave of Object.keys(LISTAS) as ClaveLista[]) pintarLista(clave)
    for (const c of casillas) c.checked = (b.ficha.vendeA ?? []).includes(c.value as Opcion)
    const precios = b.ficha.precios ?? []
    filasPrecio.forEach((fila, i) => {
      const p = precios[i] as { que?: string; desde?: number } | undefined
      const que = uno<HTMLInputElement>('[data-precio-que]', fila)
      const desde = uno<HTMLInputElement>('[data-precio-desde]', fila)
      if (que) que.value = p?.que ?? ''
      if (desde) desde.value = p?.desde ? p.desde.toLocaleString('es-PY') : ''
    })
    if (precios.length) {
      const plegado = uno<HTMLDetailsElement>('[data-campo="precios"]')
      if (plegado) plegado.open = true
    }
    if (b.ficha.busca?.length) {
      const plegado = uno<HTMLDetailsElement>('[data-campo="busca"]')
      if (plegado) plegado.open = true
    }
    donde?.pintar()
    contacto?.pintar()
    privados?.pintar()
    pintarVista()
  }

  // ---------- reanudar ----------
  const reanudar = document.querySelector<HTMLElement>('[data-reanudar]')
  const guardado = leerBorrador(almacen)
  if (reanudar && guardado && fichaConDatos(guardado.ficha)) {
    const texto = uno('[data-reanudar-texto]', reanudar)
    if (texto) texto.textContent = textoReanudar(guardado.ficha)
    reanudar.hidden = false
    uno('[data-seguir-borrador]', reanudar)?.addEventListener('click', () => {
      b = guardado
      reanudar.hidden = true
      pintarCampos()
      void logo?.restaurar()
      void fotos?.restaurar()
      mostrar(String(b.paso >= 1 && b.paso <= 6 ? b.paso : 1))
    })
    uno('[data-empezar-de-nuevo]', reanudar)?.addEventListener('click', () => {
      borrarBorrador(almacen)
      void caja.vaciar().catch(() => undefined)
      b = borradorVacio()
      reanudar.hidden = true
      pintarCampos()
      mostrar('0')
    })
  }

  // ---------- que te ayude tu IA a completar ----------
  const cajaIa = uno('[data-ia]')
  if (cajaIa)
    iniciarIa(cajaIa, ({ ficha }) => {
      // Si había una ficha a medio cargar sin elegir, se arranca de nuevo con lo de la IA.
      if (reanudar && !reanudar.hidden) {
        reanudar.hidden = true
        borrarBorrador(almacen)
        void caja.vaciar().catch(() => undefined)
        b = borradorVacio()
      }
      b.ficha = { ...b.ficha, ...ficha }
      guardarBorrador(almacen, b, new Date())
      pintarCampos()
    })

  // ---------- vista previa en el celular ----------
  const dialogo = document.querySelector<HTMLDialogElement>('[data-dialogo-vista]')
  uno('[data-abrir-vista]')?.addEventListener('click', () => {
    pintarVista()
    dialogo?.showModal()
  })
  dialogo?.querySelector('[data-cerrar-vista]')?.addEventListener('click', () => dialogo.close())

  mostrar('0', false)
}
