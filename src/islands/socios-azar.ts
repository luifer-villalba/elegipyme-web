/**
 * "Pymes que capaz no conocías": reemplaza las 4 tarjetas que trae el HTML (para
 * SEO y sin saltos de layout) por 4 al azar, con más chances para las fichas
 * completas. "Mostrame otras" vuelve a mezclar.
 */
import type { ContenidoTarjeta } from '../lib/tarjeta'
import { iniciarAhoraTarjetas } from './ahora'
import { tarjetaHtml } from './tarjeta-html'

export interface SocioAzar {
  s: string
  n: string
  /** Lo que muestra la tarjeta (contenidoTarjeta). */
  c: ContenidoTarjeta
  /** Nombre del rubro. */
  m: string
  /** Slug del rubro (el color de la tarjeta). */
  u: string
  /** Foto de portada. */
  f?: string
  w?: string
  l?: string
  i: string
  a: string
  /** Socia: lleva el sello. */
  o?: true
  p: number
}

/** Elige `cuantos` sin repetir, con probabilidad proporcional al peso. */
export function elegir<T extends { p: number }>(lista: T[], cuantos: number, azar = Math.random): T[] {
  const pool = [...lista]
  const salida: T[] = []
  while (salida.length < cuantos && pool.length > 0) {
    const total = pool.reduce((a, x) => a + x.p, 0)
    let r = azar() * total
    const i = pool.findIndex((x) => {
      r -= x.p
      return r < 0
    })
    salida.push(...pool.splice(i === -1 ? pool.length - 1 : i, 1))
  }
  return salida
}

export function iniciar(raiz: HTMLElement): void {
  const datos = raiz.querySelector<HTMLScriptElement>('script[type="application/json"]')
  const lista = raiz.querySelector<HTMLElement>('[data-lista]')
  const boton = raiz.querySelector<HTMLButtonElement>('[data-ver-otros]')
  if (!datos?.textContent || !lista) return
  const { socios, cuantos, mensaje } = JSON.parse(datos.textContent) as {
    socios: SocioAzar[]
    cuantos: number
    mensaje: string
  }
  let anteriores = new Set<string>()
  const mezclar = () => {
    // Evita repetir los que se estaban viendo, si alcanzan los socios.
    const candidatos = socios.length - anteriores.size >= cuantos ? socios.filter((x) => !anteriores.has(x.s)) : socios
    const elegidos = elegir(candidatos, cuantos)
    anteriores = new Set(elegidos.map((x) => x.s))
    lista.innerHTML = elegidos
      .map(
        (x) =>
          `<li class="h-full">${tarjetaHtml(
            {
              slug: x.s,
              nombre: x.n,
              rubro: x.u,
              rubroNombre: x.m,
              contenido: x.c,
              portada: x.f,
              whatsapp: x.w,
              logo: x.l,
              iniciales: x.i,
              avatar: x.a,
              socia: x.o
            },
            { mensaje, origen: 'inicio' }
          )}</li>`
      )
      .join('')
    iniciarAhoraTarjetas(lista)
  }
  mezclar()
  if (boton) {
    boton.hidden = false
    boton.addEventListener('click', mezclar)
  }
}
