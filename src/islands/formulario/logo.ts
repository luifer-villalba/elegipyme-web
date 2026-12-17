/**
 * Taller del logo (paso 3): elegir, recortar en cuadrado, fondo blanco,
 * nitidez y vista en tres tamaños. El recorte final se guarda en la caja
 * de imágenes con la clave `logo`.
 */
import type { CajaImagenes } from '../../lib/alta/formulario/guardado'
import {
  acercar,
  alejar,
  MENSAJES_NITIDEZ,
  mover,
  nitidez,
  type Recorte,
  recorteInicial,
  region
} from '../../lib/alta/formulario/recorte'
import { COLOR_BLANCO } from '../../styles/colores'
import { abrirImagen, dibujarLogo } from './imagenes'

export interface Logo {
  /** Trae el logo guardado, si hay. */
  restaurar(): Promise<void>
  blob(): Blob | undefined
}

/** El texto para pedirle un logo a una IA, con el nombre y el rubro ya puestos. */
export function textoParaIa(nombre: string, rubro: string): string {
  const quien = nombre ? `mi negocio "${nombre}"` : 'mi negocio'
  const deQue = rubro ? `, que es del rubro ${rubro.toLowerCase()}` : ''
  return `Haceme un logo simple para ${quien}${deQue}. Que se lea bien en chiquito, con pocos colores, fondo blanco y en forma cuadrada. Sin fotos.`
}

export function iniciarLogo(
  raiz: HTMLElement,
  caja: CajaImagenes,
  datos: () => { nombre: string; rubro: string },
  alCambiar: (url: string | undefined, error?: string) => void
): Logo {
  const uno = <T extends HTMLElement = HTMLElement>(sel: string) => raiz.querySelector<T>(sel)
  const input = uno<HTMLInputElement>('#i-logo')
  const taller = uno('[data-taller]')
  const lienzo = uno<HTMLCanvasElement>('[data-recorte]')
  const fondo = uno<HTMLButtonElement>('[data-fondo-blanco]')
  const avisoNitidez = uno('[data-nitidez]')
  const tamanos = [...raiz.querySelectorAll<HTMLImageElement>('[data-tamano]')]
  const textoIa = uno<HTMLTextAreaElement>('[data-texto-ia]')

  let img: ImageBitmap | undefined
  let r: Recorte = { zoom: 1, x: 0, y: 0 }
  let fondoBlanco = false
  let actual: Blob | undefined
  let url: string | undefined
  let reloj: ReturnType<typeof setTimeout> | undefined
  let tanda = 0
  // Cuenta los logos elegidos: si la persona elige uno mientras se restaura el guardado, gana el suyo.
  let elegidos = 0

  function pintarRecorte(): void {
    if (!img || !lienzo) return
    const ctx = lienzo.getContext('2d')
    if (!ctx) return
    const { sx, sy, lado } = region(r, img.width, img.height)
    ctx.clearRect(0, 0, lienzo.width, lienzo.height)
    if (fondoBlanco) {
      ctx.fillStyle = COLOR_BLANCO
      ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    }
    ctx.drawImage(img, sx, sy, lado, lado, 0, 0, lienzo.width, lienzo.height)
    const n = nitidez(lado)
    if (avisoNitidez) avisoNitidez.textContent = n === 'bien' ? '' : MENSAJES_NITIDEZ[n]
  }

  function mostrarLogo(blob: Blob): void {
    if (url) URL.revokeObjectURL(url)
    url = URL.createObjectURL(blob)
    for (const t of tamanos) t.src = url
    alCambiar(url)
  }

  /** Arma el recorte final un rato después del último toque, y lo guarda. */
  function guardarPronto(): void {
    clearTimeout(reloj)
    const mia = ++tanda
    reloj = setTimeout(async () => {
      if (!img) return
      const blob = await dibujarLogo(img, r, fondoBlanco)
      if (mia !== tanda) return
      actual = blob
      mostrarLogo(blob)
      await caja.poner('logo', blob).catch(() => undefined)
    }, 250)
  }

  function cambiar(nuevo: Recorte): void {
    r = nuevo
    pintarRecorte()
    guardarPronto()
  }

  async function usar(bitmap: ImageBitmap): Promise<void> {
    img = bitmap
    r = recorteInicial(bitmap.width, bitmap.height)
    if (taller) taller.hidden = false
    pintarRecorte()
    guardarPronto()
  }

  input?.addEventListener('change', async () => {
    elegidos++
    const archivo = input.files?.[0]
    input.value = ''
    if (!archivo) return
    const abierta = await abrirImagen(archivo)
    if ('error' in abierta) {
      alCambiar(url, abierta.error)
      return
    }
    fondoBlanco = false
    fondo?.setAttribute('aria-pressed', 'false')
    await usar(abierta)
  })

  raiz.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!boton || !img) return
    const { width: an, height: al } = img
    if (boton.dataset.zoom === 'mas') cambiar(acercar(r, an, al))
    else if (boton.dataset.zoom === 'menos') cambiar(alejar(r, an, al))
    else if (boton.dataset.mover) {
      const [dx, dy] = boton.dataset.mover.split(',').map(Number) as [-1 | 0 | 1, -1 | 0 | 1]
      cambiar(mover(r, dx, dy, an, al))
    } else if (boton.hasAttribute('data-fondo-blanco')) {
      fondoBlanco = !fondoBlanco
      boton.setAttribute('aria-pressed', String(fondoBlanco))
      cambiar(r)
    }
  })

  // Con el teclado: flechas para mover, + y - para acercar y alejar.
  taller?.addEventListener('keydown', (e) => {
    if (!img) return
    const { width: an, height: al } = img
    const flechas: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1]
    }
    const flecha = flechas[e.key]
    if (flecha) cambiar(mover(r, flecha[0], flecha[1], an, al))
    else if (e.key === '+') cambiar(acercar(r, an, al))
    else if (e.key === '-') cambiar(alejar(r, an, al))
    else return
    e.preventDefault()
  })

  // El texto para la IA se arma al abrir la guía, con lo último que cargó.
  uno<HTMLDetailsElement>('[data-sin-logo]')?.addEventListener('toggle', () => {
    const { nombre, rubro } = datos()
    if (textoIa) textoIa.value = textoParaIa(nombre, rubro)
  })
  uno('[data-copiar-ia]')?.addEventListener('click', async () => {
    if (!textoIa) return
    const listo = uno('[data-copiado]')
    try {
      await navigator.clipboard.writeText(textoIa.value)
      if (listo) listo.textContent = 'Copiado. Pegalo en la IA que uses.'
    } catch {
      textoIa.select()
      if (listo) listo.textContent = 'Mantené apretado el texto y elegí Copiar.'
    }
  })

  return {
    async restaurar() {
      const antes = elegidos
      const guardado = await caja.sacar('logo').catch(() => undefined)
      if (!guardado || elegidos !== antes) return
      try {
        const abierto = await createImageBitmap(guardado)
        if (elegidos !== antes) {
          abierto.close()
          return
        }
        actual = guardado
        mostrarLogo(guardado)
        img = abierto
        r = recorteInicial(img.width, img.height)
        if (taller) taller.hidden = false
        pintarRecorte()
      } catch {
        // Si no se puede volver a abrir, queda el logo guardado sin recorte.
      }
    },
    blob: () => actual
  }
}
