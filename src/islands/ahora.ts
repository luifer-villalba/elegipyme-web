/**
 * "Ahora mismo": el abierto/cerrado con la hora de Asunción y el "¿Hace envíos a tu ciudad?".
 * También pone en negrita el día de hoy en la tabla de "Horarios y dónde estamos".
 * Lo que se lee sin JS (horario y cobertura) ya está en la página; esto solo suma.
 */
import { llegaA } from '../lib/ficha/cobertura'
import type { Cobertura, Horarios } from '../lib/ficha/esquema'
import { diaDeHoy, estadoAhora } from '../lib/ficha/horario'

function leer<T>(json: string | undefined): T | undefined {
  if (!json) return undefined
  try {
    return JSON.parse(json) as T
  } catch {
    return undefined
  }
}

/** Si no se puede decidir (estadoAhora da undefined), la caja sigue oculta: mejor nada que mentir. */
function mostrarEstado(raiz: HTMLElement): void {
  const caja = raiz.querySelector<HTMLElement>('[data-estado]')
  const texto = raiz.querySelector<HTMLElement>('[data-estado-texto]')
  const punto = raiz.querySelector<HTMLElement>('[data-punto]')
  const estado = estadoAhora(leer<Horarios>(raiz.dataset.horarios), new Date())
  if (!caja || !texto || !estado) return
  texto.textContent = estado.texto
  punto?.classList.toggle('bg-whatsapp', estado.abierto)
  punto?.classList.toggle('bg-secundario', !estado.abierto)
  caja.hidden = false
}

function activarCiudad(raiz: HTMLElement): void {
  const cobertura = leer<Cobertura>(raiz.dataset.cobertura)
  const caja = raiz.querySelector<HTMLElement>('[data-elegir-ciudad]')
  const select = raiz.querySelector<HTMLSelectElement>('[data-ciudad-elegida]')
  const respuesta = raiz.querySelector<HTMLElement>('[data-respuesta]')
  if (!cobertura || !caja || !select || !respuesta) return
  const responder = () => {
    const ciudad = select.value
    if (!ciudad) respuesta.textContent = ''
    else if (llegaA(cobertura, raiz.dataset.ciudad, ciudad)) respuesta.textContent = `Sí, llega a ${ciudad}.`
    else respuesta.textContent = `Según su ficha, no llega a ${ciudad}. Escribile y preguntá.`
  }
  select.addEventListener('change', responder)
  responder()
  caja.hidden = false
}

export function iniciarAhora(raiz: HTMLElement): void {
  mostrarEstado(raiz)
  activarCiudad(raiz)
}

/** En la tabla de horarios, el día de hoy en Asunción va en negrita. Si no se sabe qué día es, queda igual. */
export function resaltarHoy(tabla: HTMLElement): void {
  const hoy = diaDeHoy(new Date())
  if (hoy === undefined) return
  const fila = tabla.querySelector<HTMLElement>(`tr[data-dia="${hoy}"]`)
  if (!fila) return
  fila.classList.add('font-extrabold')
  fila.querySelector('th')?.classList.replace('font-semibold', 'font-extrabold')
  fila.setAttribute('aria-current', 'date')
}
