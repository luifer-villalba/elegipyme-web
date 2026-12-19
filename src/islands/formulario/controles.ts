/**
 * Piezas que comparten los pasos 4 y 5: casillas que arman una lista, opciones
 * de una sola respuesta y campos de texto que pasan por corregirTexto.
 */
import { corregirTexto } from '../../lib/alta/formulario/correcciones'
import type { Ficha } from '../../lib/ficha/esquema'

export interface Contexto {
  ficha: () => Partial<Ficha>
  poner: (clave: string, valor: unknown) => void
  cambio: (campo?: string) => void
  error: (campo: string, mensaje: string, tipo?: 'error' | 'aviso') => void
  validar: (campo: string) => void
}

/** Píldora de cada etiqueta cargada (productos, lo que buscás, ciudades). */
export const CLASE_ETIQUETA = 'flex items-center rounded-full bg-accion-claro pl-3 font-semibold text-accion-texto'

/** Botón × para sacar una etiqueta: sigue de 44 px. */
export const CLASE_QUITAR = 'min-h-11 min-w-11 text-lg font-bold'

export interface Pintable {
  pintar(): void
}

const leer = (ctx: Contexto, clave: string): unknown => (ctx.ficha() as Record<string, unknown>)[clave]

/** Casillas `[data-multi="clave"]`: lo marcado va a la ficha como lista. */
export function casillas(raiz: ParentNode, clave: string, ctx: Contexto, alCambiar?: () => void): Pintable {
  const lista = [...raiz.querySelectorAll<HTMLInputElement>(`[data-multi="${clave}"]`)]
  for (const c of lista) {
    c.addEventListener('change', () => {
      ctx.poner(
        clave,
        lista.filter((x) => x.checked).map((x) => x.value)
      )
      alCambiar?.()
      ctx.cambio(clave)
    })
  }
  return {
    pintar() {
      const valor = (leer(ctx, clave) as string[] | undefined) ?? []
      for (const c of lista) c.checked = valor.includes(c.value)
    }
  }
}

/** Campo de texto suelto (`#i-clave`): se guarda al escribir y se corrige al salir. */
export function texto(raiz: ParentNode, clave: string, ctx: Contexto): Pintable {
  const input = raiz.querySelector<HTMLInputElement>(`#i-${clave}`)
  if (!input) return { pintar() {} }
  input.addEventListener('input', () => {
    ctx.poner(clave, input.value.trim() ? input.value.trim() : undefined)
    ctx.cambio(clave)
  })
  input.addEventListener('change', () => {
    const c = corregirTexto(input.value)
    input.value = c.valor
    ctx.poner(clave, c.valor || undefined)
    ctx.cambio(clave)
    ctx.validar(clave)
    if (c.aviso) ctx.error(clave, c.aviso, 'aviso')
  })
  return {
    pintar() {
      input.value = (leer(ctx, clave) as string | undefined) ?? ''
    }
  }
}

/** Lista de etiquetas con botón "Agregar" y una × por cada una. */
export function etiquetas(
  input: HTMLInputElement,
  agregar: HTMLButtonElement | null,
  ul: HTMLElement,
  opciones: {
    leer: () => string[]
    guardar: (lista: string[]) => void
    max: number
    aviso: (mensaje: string) => void
  }
): Pintable {
  function pintar(): void {
    ul.replaceChildren(
      ...opciones.leer().map((valor, i) => {
        const li = document.createElement('li')
        li.className = CLASE_ETIQUETA
        const span = document.createElement('span')
        span.textContent = valor
        const sacar = document.createElement('button')
        sacar.type = 'button'
        sacar.className = CLASE_QUITAR
        sacar.textContent = '×'
        sacar.setAttribute('aria-label', `Sacar ${valor}`)
        sacar.addEventListener('click', () => {
          const lista = [...opciones.leer()]
          lista.splice(i, 1)
          opciones.guardar(lista)
          pintar()
          input.focus()
        })
        li.append(span, sacar)
        return li
      })
    )
  }
  function sumar(): void {
    const valor = corregirTexto(input.value).valor
    if (!valor) return
    const lista = [...opciones.leer()]
    input.value = ''
    if (lista.some((v) => v.toLocaleLowerCase('es') === valor.toLocaleLowerCase('es'))) return
    if (lista.length >= opciones.max) {
      opciones.aviso(`Ya tenés ${opciones.max}. Sacá una para sumar otra.`)
      return
    }
    lista.push(valor)
    opciones.guardar(lista)
    pintar()
  }
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      sumar()
    }
  })
  agregar?.addEventListener('click', () => {
    sumar()
    input.focus()
  })
  return { pintar }
}
