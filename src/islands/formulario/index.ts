/**
 * Isla del formulario /sumate/cargar. Muestra un paso a la vez.
 * T8a: solo la navegación entre pasos; validar, guardar y la vista previa llegan en 8b.
 */
import { PASOS } from '../../lib/alta/formulario/pasos'

export function iniciar(): void {
  const form = document.querySelector<HTMLFormElement>('#formulario')
  if (!form) return
  const secciones = [...form.querySelectorAll<HTMLElement>('[data-paso]')]
  const progreso = form.querySelector<HTMLElement>('[data-progreso]')
  const progresoTexto = form.querySelector<HTMLElement>('[data-progreso-texto]')
  let actual = '0'

  const mostrar = (paso: string): void => {
    actual = paso
    for (const s of secciones) s.hidden = s.dataset.paso !== paso
    const n = Number(paso)
    if (progreso) progreso.hidden = !(n >= 1 && n <= 6)
    if (progresoTexto && n >= 1 && n <= 6) progresoTexto.textContent = `Paso ${n} de 6: ${PASOS[n - 1].titulo}`
    form.querySelector<HTMLElement>(`[data-paso="${paso}"] [tabindex="-1"]`)?.focus()
    window.scrollTo({ top: 0 })
  }

  form.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!boton) return
    if (boton.dataset.ir !== undefined) mostrar(boton.dataset.ir)
    else if (boton.hasAttribute('data-sig')) {
      const n = Number(actual)
      if (n >= 1 && n < 6) mostrar(String(n + 1))
    }
  })

  const dialogo = document.querySelector<HTMLDialogElement>('[data-dialogo-vista]')
  form.querySelector('[data-abrir-vista]')?.addEventListener('click', () => dialogo?.showModal())
  dialogo?.querySelector('[data-cerrar-vista]')?.addEventListener('click', () => dialogo.close())
}
