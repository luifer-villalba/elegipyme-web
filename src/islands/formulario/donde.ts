/**
 * Paso 4, dónde y cuándo: cómo atendés, ciudad, barrio, cobertura, envío,
 * horarios con plantillas y la dirección si hay local a la calle.
 */
import type { Cobertura, Horarios } from '../../lib/ficha/esquema'
import { type Contexto, casillas, etiquetas, type Pintable, texto } from './controles'
import { aplicarPlantilla, armarCobertura, type FilaHorario, filasDeHorarios, horariosDeFilas } from './horarios'

export function iniciarDonde(raiz: HTMLElement, ctx: Contexto): Pintable {
  const uno = <T extends Element = HTMLElement>(sel: string): T | null => raiz.querySelector<T>(sel)
  const todos = <T extends Element = HTMLElement>(sel: string): T[] => [...raiz.querySelectorAll<T>(sel)]

  // ---------- dirección: solo con local a la calle ----------
  const bloqueDireccion = uno('[data-direccion]')
  const sinDireccion = uno<HTMLInputElement>('[data-sin-direccion]')
  const iDireccion = uno<HTMLInputElement>('#i-direccion')
  const iReferencia = uno<HTMLInputElement>('#i-referencia')
  const camposDireccion = uno('[data-campos-direccion]')
  function guardarDireccion(): void {
    const t = iDireccion?.value.trim() ?? ''
    const r = iReferencia?.value.trim() ?? ''
    const conLocal = (ctx.ficha().atencion ?? []).includes('local')
    if (!conLocal || sinDireccion?.checked || (!t && !r)) ctx.poner('direccion', undefined)
    else ctx.poner('direccion', { texto: t, ...(r ? { referencia: r } : {}) })
  }
  function pintarDireccion(): void {
    const conLocal = (ctx.ficha().atencion ?? []).includes('local')
    if (bloqueDireccion) bloqueDireccion.hidden = !conLocal
    if (camposDireccion) camposDireccion.hidden = Boolean(sinDireccion?.checked)
  }
  for (const input of [iDireccion, iReferencia]) {
    input?.addEventListener('input', () => {
      guardarDireccion()
      ctx.cambio('direccion')
    })
  }
  sinDireccion?.addEventListener('change', () => {
    pintarDireccion()
    guardarDireccion()
    ctx.error('direccion', '')
    ctx.cambio('direccion')
  })

  const atencion = casillas(raiz, 'atencion', ctx, () => {
    pintarDireccion()
    guardarDireccion()
  })
  const ciudad = texto(raiz, 'ciudad', ctx)
  const barrio = texto(raiz, 'barrio', ctx)
  const envio = casillas(raiz, 'envio', ctx)

  // ---------- cobertura ----------
  const radios = todos<HTMLInputElement>('[data-cobertura]')
  const bloqueCiudades = uno('[data-ciudades]')
  let ciudades: string[] = []
  const tipoElegido = (): string => radios.find((r) => r.checked)?.value ?? ''
  function guardarCobertura(): void {
    ctx.poner('cobertura', armarCobertura(tipoElegido(), ciudades))
    if (bloqueCiudades) bloqueCiudades.hidden = tipoElegido() !== 'ciudades'
    ctx.cambio('cobertura')
  }
  for (const r of radios) r.addEventListener('change', guardarCobertura)
  const iCiudades = uno<HTMLInputElement>('#i-cobertura-ciudades')
  const listaCiudades =
    iCiudades && uno('[data-lista-ciudades]')
      ? etiquetas(
          iCiudades,
          uno<HTMLButtonElement>('[data-agregar-ciudad]'),
          uno('[data-lista-ciudades]') as HTMLElement,
          {
            leer: () => ciudades,
            guardar: (lista) => {
              ciudades = lista
              guardarCobertura()
            },
            max: 20,
            aviso: (m) => ctx.error('cobertura', m)
          }
        )
      : undefined

  // ---------- horarios ----------
  const filas = todos('[data-dia]')
  function leerFilas(): FilaHorario[] {
    return filas.map((fila) => ({
      dia: fila.dataset.dia as FilaHorario['dia'],
      abre: fila.querySelector<HTMLInputElement>('[data-abre]')?.checked ?? false,
      desde: fila.querySelector<HTMLInputElement>('[data-desde]')?.value ?? '',
      hasta: fila.querySelector<HTMLInputElement>('[data-hasta]')?.value ?? ''
    }))
  }
  function pintarFilas(lista: FilaHorario[]): void {
    for (const f of lista) {
      const fila = filas.find((x) => x.dataset.dia === f.dia)
      if (!fila) continue
      const abre = fila.querySelector<HTMLInputElement>('[data-abre]')
      const horas = fila.querySelector<HTMLElement>('[data-horas]')
      if (abre) abre.checked = f.abre
      if (horas) horas.hidden = !f.abre
      const desde = fila.querySelector<HTMLInputElement>('[data-desde]')
      const hasta = fila.querySelector<HTMLInputElement>('[data-hasta]')
      if (desde) desde.value = f.desde
      if (hasta) hasta.value = f.hasta
    }
  }
  function guardarHorarios(): void {
    ctx.poner('horarios', horariosDeFilas(leerFilas()))
    ctx.cambio('horarios')
  }
  for (const fila of filas) {
    const abre = fila.querySelector<HTMLInputElement>('[data-abre]')
    abre?.addEventListener('change', () => {
      const lista = leerFilas()
      const f = lista.find((x) => x.dia === fila.dataset.dia)
      // Al abrir un día vacío se copia el horario del último día abierto, para no escribirlo de nuevo.
      if (f?.abre && !f.desde && !f.hasta) {
        const otro = lista.filter((x) => x.abre && x.desde && x.hasta).pop()
        f.desde = otro?.desde ?? '08:00'
        f.hasta = otro?.hasta ?? '17:00'
      }
      pintarFilas(lista)
      guardarHorarios()
    })
    for (const hora of fila.querySelectorAll<HTMLInputElement>('[data-desde], [data-hasta]')) {
      hora.addEventListener('input', guardarHorarios)
    }
  }
  for (const boton of todos<HTMLButtonElement>('[data-plantilla]')) {
    boton.addEventListener('click', () => {
      pintarFilas(aplicarPlantilla(Number(boton.dataset.plantilla)))
      guardarHorarios()
      ctx.validar('horarios')
    })
  }

  return {
    pintar() {
      atencion.pintar()
      ciudad.pintar()
      barrio.pintar()
      envio.pintar()
      const cobertura = ctx.ficha().cobertura as Cobertura | undefined
      ciudades = [...(cobertura?.ciudades ?? [])]
      for (const r of radios) r.checked = r.value === cobertura?.tipo
      if (bloqueCiudades) bloqueCiudades.hidden = cobertura?.tipo !== 'ciudades'
      listaCiudades?.pintar()
      pintarFilas(filasDeHorarios(ctx.ficha().horarios as Horarios | undefined))
      const d = ctx.ficha().direccion
      if (iDireccion) iDireccion.value = d?.texto ?? ''
      if (iReferencia) iReferencia.value = d?.referencia ?? ''
      if (sinDireccion) sinDireccion.checked = false
      pintarDireccion()
    }
  }
}
