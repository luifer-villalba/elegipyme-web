/**
 * Sugerencias mientras escribís en los cuadros de búsqueda fuera de /buscar
 * (inicio, rubro, 404). Combobox ARIA: flechas, Enter y Escape. Sin JS, el
 * formulario sigue mandando a /buscar.
 */
import { MIN_LETRAS, type Sugerencia, sugerenciasDe } from '../lib/busqueda/sugerencias'
import { cargarMotor } from './motor-compartido'

export function iniciarSugerencias(form: HTMLFormElement): void {
  const input = form.querySelector<HTMLInputElement>('input[name="q"]')
  const lista = form.querySelector<HTMLUListElement>('[data-lista-sugerencias]')
  if (!input || !lista) return

  let opciones: HTMLAnchorElement[] = []
  let activa = -1

  const cerrar = () => {
    lista.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    activa = -1
  }

  const marcar = (i: number) => {
    activa = i
    opciones.forEach((o, j) => {
      o.setAttribute('aria-selected', String(j === i))
    })
    if (i >= 0) {
      input.setAttribute('aria-activedescendant', opciones[i].id)
      opciones[i].scrollIntoView({ block: 'nearest' })
    } else input.removeAttribute('aria-activedescendant')
  }

  const opcion = (href: string, i: number, titulo: string, detalle?: string) => {
    const li = document.createElement('li')
    li.setAttribute('role', 'presentation')
    const a = document.createElement('a')
    a.href = href
    a.id = `${lista.id}-${i}`
    a.setAttribute('role', 'option')
    a.setAttribute('aria-selected', 'false')
    a.className = 'sugerencia'
    const b = document.createElement('span')
    b.className = 'sugerencia-nombre'
    b.textContent = titulo
    a.append(b)
    if (detalle) {
      const d = document.createElement('span')
      d.className = 'sugerencia-detalle'
      d.textContent = detalle
      a.append(d)
    }
    li.append(a)
    return { li, a }
  }

  const pintar = (texto: string, items: Sugerencia[]) => {
    if (items.length === 0) return cerrar()
    lista.replaceChildren()
    opciones = []
    items.forEach((s, i) => {
      const { li, a } = opcion(`/${s.slug}`, i, s.nombre, s.detalle)
      lista.append(li)
      opciones.push(a)
    })
    const todos = opcion(`/buscar?q=${encodeURIComponent(texto)}`, items.length, 'Ver todos los resultados')
    todos.a.classList.add('sugerencia-todos')
    lista.append(todos.li)
    opciones.push(todos.a)
    lista.hidden = false
    input.setAttribute('aria-expanded', 'true')
    marcar(-1)
  }

  const precargar = () => void cargarMotor().catch(() => {})
  input.addEventListener('focus', precargar, { once: true })
  input.addEventListener('pointerdown', precargar, { once: true })

  let espera: ReturnType<typeof setTimeout> | undefined
  input.addEventListener('input', () => {
    clearTimeout(espera)
    const texto = input.value.trim()
    if (texto.length < MIN_LETRAS) return cerrar()
    espera = setTimeout(async () => {
      try {
        const { motor } = await cargarMotor()
        // Si siguió escribiendo mientras cargaba, gana lo último.
        if (input.value.trim() !== texto) return
        pintar(texto, sugerenciasDe(motor, texto))
      } catch (error) {
        cerrar()
        console.error('[sugerencias]', error)
      }
    }, 180)
  })

  input.addEventListener('keydown', (e) => {
    if (lista.hidden) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      marcar(activa + 1 >= opciones.length ? 0 : activa + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      marcar(activa <= 0 ? opciones.length - 1 : activa - 1)
    } else if (e.key === 'Enter' && activa >= 0) {
      e.preventDefault()
      location.href = opciones[activa].href
    } else if (e.key === 'Escape') {
      cerrar()
    }
  })

  // Al salir del campo se cierra, salvo que el foco o el toque vaya a la lista.
  lista.addEventListener('pointerdown', (e) => e.preventDefault())
  input.addEventListener('blur', cerrar)
  document.addEventListener('pointerdown', (e) => {
    if (!form.contains(e.target as Node)) cerrar()
  })
}
