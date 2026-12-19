/**
 * Fotos de trabajos (paso 3): hasta 8, achicadas en el navegador, con pie,
 * para subir, bajar o sacar. Viven en la caja como `foto-0` … `foto-7`;
 * los pies van en el borrador (`b.pies`).
 */
import type { CajaImagenes } from '../../lib/alta/formulario/guardado'
import { abrirImagen, achicarFoto } from './imagenes'

export const MAX_FOTOS = 8
const LARGO_PIE = 80

export interface Fotos {
  restaurar(): Promise<void>
  blobs(): Blob[]
}

interface Foto {
  blob: Blob
  url: string
}

/** Mueve un elemento un lugar arriba (-1) o abajo (+1). Sin cambios si se sale. */
export function correr<T>(lista: T[], i: number, paso: -1 | 1): T[] {
  const j = i + paso
  if (i < 0 || i >= lista.length || j < 0 || j >= lista.length) return lista
  const copia = [...lista]
  ;[copia[i], copia[j]] = [copia[j] as T, copia[i] as T]
  return copia
}

export function iniciarFotos(
  raiz: HTMLElement,
  caja: CajaImagenes,
  pies: { leer(): string[]; poner(p: string[]): void },
  alCambiar: (fotos: { url: string; pie?: string }[], aviso?: string) => void
): Fotos {
  const input = raiz.querySelector<HTMLInputElement>('#i-fotos')
  const lista = raiz.querySelector<HTMLOListElement>('[data-lista-fotos]')
  const elegir = raiz.querySelector<HTMLElement>('[data-elegir-fotos]')
  let fotos: Foto[] = []
  // Cuenta los cambios de la persona: si cambia algo mientras se restauran las guardadas, gana lo suyo.
  let cambios = 0
  let cola: Promise<void> = Promise.resolve()

  const avisar = (aviso?: string) =>
    alCambiar(
      fotos.map((f, i) => ({ url: f.url, ...(pies.leer()[i] ? { pie: pies.leer()[i] } : {}) })),
      aviso
    )

  /** Reescribe la caja entera, de a una vez: así el orden de las claves es el de la lista. */
  function guardar(): Promise<void> {
    cola = cola.then(escribir)
    return cola
  }
  async function escribir(): Promise<void> {
    try {
      for (const [i, f] of fotos.entries()) await caja.poner(`foto-${i}`, f.blob)
      for (let i = fotos.length; i < MAX_FOTOS; i++) await caja.quitar(`foto-${i}`)
    } catch {
      // Sin espacio o caja cerrada: las fotos siguen en la página mientras esté abierta.
    }
  }

  function boton(texto: string, accion: string, i: number, etiqueta: string, apagado = false): HTMLButtonElement {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'boton boton-secundario'
    b.textContent = texto
    b.dataset.accion = accion
    b.dataset.i = String(i)
    b.setAttribute('aria-label', etiqueta)
    b.disabled = apagado
    return b
  }

  function pintar(): void {
    if (!lista) return
    const textos = pies.leer()
    lista.replaceChildren(
      ...fotos.map((f, i) => {
        const li = document.createElement('li')
        li.className = 'tarjeta grid gap-3 p-3'
        const fila = document.createElement('div')
        fila.className = 'flex items-start gap-3'
        const img = document.createElement('img')
        img.src = f.url
        img.alt = textos[i] || `Foto ${i + 1}`
        img.className = 'h-20 w-20 shrink-0 rounded-md object-cover'
        const campo = document.createElement('div')
        campo.className = 'grow'
        const label = document.createElement('label')
        label.htmlFor = `i-pie-${i}`
        label.className = 'text-sm font-semibold'
        label.textContent = `Qué se ve en la foto ${i + 1}`
        const pie = document.createElement('input')
        pie.id = `i-pie-${i}`
        pie.className = 'campo mt-1'
        pie.maxLength = LARGO_PIE
        pie.value = textos[i] ?? ''
        pie.dataset.pie = String(i)
        campo.append(label, pie)
        fila.append(img, campo)
        const botones = document.createElement('div')
        botones.className = 'flex flex-wrap gap-2'
        botones.append(
          boton('Subir', 'subir', i, `Subir la foto ${i + 1}`, i === 0),
          boton('Bajar', 'bajar', i, `Bajar la foto ${i + 1}`, i === fotos.length - 1),
          boton('Sacar', 'sacar', i, `Sacar la foto ${i + 1}`)
        )
        li.append(fila, botones)
        return li
      })
    )
    if (elegir) elegir.hidden = fotos.length >= MAX_FOTOS
  }

  function ordenarPies(orden: number[]): void {
    const viejos = pies.leer()
    pies.poner(orden.map((i) => viejos[i] ?? ''))
  }

  input?.addEventListener('change', async () => {
    cambios++
    const archivos = [...(input.files ?? [])]
    input.value = ''
    const errores: string[] = []
    let sobran = false
    for (const archivo of archivos) {
      // El lugar se mira en cada vuelta: otra tanda o un "Sacar" pueden cambiarlo mientras se achica.
      if (fotos.length >= MAX_FOTOS) {
        sobran = true
        break
      }
      const abierta = await abrirImagen(archivo)
      if ('error' in abierta) {
        errores.push(abierta.error)
        continue
      }
      const blob = await achicarFoto(abierta)
      abierta.close()
      if (fotos.length >= MAX_FOTOS) {
        sobran = true
        break
      }
      fotos.push({ blob, url: URL.createObjectURL(blob) })
    }
    if (sobran) errores.push(`Entran hasta ${MAX_FOTOS} fotos. Sacá una para sumar otra.`)
    pintar()
    await guardar()
    avisar([...new Set(errores)].join(' ') || undefined)
  })

  lista?.addEventListener('input', (e) => {
    const pie = (e.target as HTMLElement).closest<HTMLInputElement>('[data-pie]')
    if (!pie) return
    const i = Number(pie.dataset.pie)
    const nuevos = [...pies.leer()]
    while (nuevos.length < fotos.length) nuevos.push('')
    nuevos[i] = pie.value.trim()
    pies.poner(nuevos.slice(0, fotos.length))
    const img = pie.closest('li')?.querySelector('img')
    if (img) img.alt = nuevos[i] || `Foto ${i + 1}`
    avisar()
  })

  lista?.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-accion]')
    if (!b) return
    cambios++
    const i = Number(b.dataset.i)
    const orden = fotos.map((_, k) => k)
    let foco: number | undefined
    if (b.dataset.accion === 'sacar') {
      const [fuera] = fotos.splice(i, 1)
      if (fuera) URL.revokeObjectURL(fuera.url)
      orden.splice(i, 1)
      foco = Math.min(i, fotos.length - 1)
    } else {
      const paso = b.dataset.accion === 'subir' ? -1 : 1
      fotos = correr(fotos, i, paso)
      orden.splice(0, orden.length, ...correr(orden, i, paso))
      foco = i + paso
    }
    ordenarPies(orden)
    pintar()
    // El foco sigue a la foto que se movió, o queda en la de al lado si se sacó.
    if (foco !== undefined && foco >= 0) {
      const accion = b.dataset.accion === 'sacar' ? 'sacar' : b.dataset.accion
      const destino =
        lista.querySelector<HTMLButtonElement>(`[data-accion="${accion}"][data-i="${foco}"]:not(:disabled)`) ??
        lista.querySelector<HTMLButtonElement>(`[data-i="${foco}"]:not(:disabled)`)
      destino?.focus()
    } else input?.focus()
    await guardar()
    avisar()
  })

  return {
    async restaurar() {
      const antes = cambios
      const vueltas: Foto[] = []
      for (let i = 0; i < MAX_FOTOS; i++) {
        const blob = await caja.sacar(`foto-${i}`).catch(() => undefined)
        if (!blob) break
        vueltas.push({ blob, url: URL.createObjectURL(blob) })
      }
      if (!vueltas.length) return
      if (cambios !== antes) {
        for (const f of vueltas) URL.revokeObjectURL(f.url)
        return
      }
      fotos = vueltas
      pintar()
      avisar()
    },
    blobs: () => fotos.map((f) => f.blob)
  }
}
