/**
 * Kit al aprobar (EP-036): imágenes para el feed de Instagram (1080×1080) y
 * para el estado de WhatsApp o la historia de Instagram (1080×1920).
 *
 * Van en una dirección fija (/<slug>/instagram.png y /<slug>/estado.png) para
 * que el email de aprobada las pueda enlazar (D-029, D-033). Siempre son la
 * versión generada: color y trama del rubro, el nombre y el QR a la ficha.
 */
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import sharp from 'sharp'
import { rubroPorSlug } from '../../data/rubros'
import { COLOR_BLANCO, COLOR_TEXTO } from '../../styles/colores'
import { qrPng } from '../compartir'
import type { Socio } from '../ficha/vista'
import { actividad, linkCorto } from '../presentacion'
import { cargarFuentes, el, svgTrama } from './portadas'

export const TAMANOS_KIT = {
  instagram: { ancho: 1080, alto: 1080 },
  estado: { ancho: 1080, alto: 1920 }
} as const
export type TipoKit = keyof typeof TAMANOS_KIT

function tamanoNombre(nombre: string, estado: boolean): number {
  const base = estado ? 96 : 80
  if (nombre.length <= 22) return base
  if (nombre.length <= 34) return Math.round(base * 0.8)
  if (nombre.length <= 50) return Math.round(base * 0.66)
  return Math.round(base * 0.56)
}

/** Qué dice arriba del QR: lo mismo que el cartel impreso. */
export const llamadoKit = (s: Socio) =>
  s.telefono?.whatsapp ? 'Escaneá y pedí por WhatsApp' : 'Escaneá y mirá lo que hacemos'

export async function imagenKit(s: Socio, tipo: TipoKit): Promise<Buffer> {
  const { ancho, alto } = TAMANOS_KIT[tipo]
  const estado = tipo === 'estado'
  const rubro = rubroPorSlug(s.rubro)
  const linea = [actividad(s), s.ciudad].filter(Boolean).join(' · ')
  const qr = `data:image/png;base64,${(await qrPng(s.slug)).toString('base64')}`
  const lado = estado ? 480 : 300
  // Márgenes: en el estado, arriba y abajo quedan libres para lo que pone WhatsApp o Instagram.
  const m = { x: 56, arriba: estado ? 180 : 56, abajo: estado ? 220 : 56 }
  const interior = ancho - 2 * m.x

  // Arriba, sobre el color plano del rubro (AA con blanco, controlado por check-contrast).
  const cabeza = el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 24,
      padding: 32,
      backgroundColor: rubro.color,
      maxWidth: interior - 64
    },
    [
      el(
        'div',
        {
          display: 'flex',
          border: `3px solid ${COLOR_BLANCO}`,
          borderRadius: 4,
          padding: '8px 14px',
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: 2,
          color: COLOR_BLANCO
        },
        s.socia ? `SOCIO ASOMIPYMES · ${rubro.corto.toUpperCase()}` : rubro.corto.toUpperCase()
      ),
      el(
        'div',
        {
          display: 'flex',
          fontSize: tamanoNombre(s.nombre, estado),
          fontWeight: 800,
          lineHeight: 1.08,
          color: COLOR_BLANCO
        },
        s.nombre
      ),
      ...(linea ? [el('div', { display: 'flex', fontSize: 36, fontWeight: 600, color: COLOR_BLANCO }, linea)] : [])
    ]
  )

  // Abajo, tarjeta blanca con el QR y el link corto.
  const tarjeta = el(
    'div',
    {
      display: 'flex',
      flexDirection: estado ? 'column' : 'row',
      alignItems: 'center',
      gap: estado ? 28 : 36,
      padding: 36,
      borderRadius: 8,
      width: interior - 72,
      backgroundColor: COLOR_BLANCO,
      color: COLOR_TEXTO
    },
    [
      { type: 'img', props: { src: qr, width: lado, height: lado } },
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          alignItems: estado ? 'center' : 'flex-start',
          textAlign: estado ? 'center' : 'left',
          gap: 16,
          maxWidth: estado ? interior - 144 : interior - 144 - lado - 36
        },
        [
          el('div', { display: 'flex', fontSize: estado ? 48 : 40, fontWeight: 800, lineHeight: 1.15 }, llamadoKit(s)),
          el('div', { display: 'flex', fontSize: estado ? 40 : 32, fontWeight: 700 }, linkCorto(s.slug))
        ]
      )
    ]
  )

  // Satori suma el relleno al tamaño: por eso la caja de adentro va con medida fija y margen.
  const caja = el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      width: interior,
      height: alto - m.arriba - m.abajo,
      marginTop: m.arriba,
      marginLeft: m.x
    },
    [cabeza, tarjeta]
  )
  const raiz = el('div', { display: 'flex', width: ancho, height: alto }, [caja])
  const capa = await satori(raiz as unknown as Parameters<typeof satori>[0], {
    width: ancho,
    height: alto,
    fonts: await cargarFuentes()
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}"><rect width="${ancho}" height="${alto}" fill="${rubro.color}"/>${svgTrama(rubro.trama, ancho, alto)}${capa}</svg>`
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: ancho } }).render().asPng()
  return sharp(png).png({ palette: true, compressionLevel: 9 }).toBuffer()
}
