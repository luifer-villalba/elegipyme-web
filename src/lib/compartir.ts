/** QR y vCard de cada ficha, generados al compilar. */
import QRCode from 'qrcode'
import { COLOR_BLANCO, COLOR_TEXTO } from '../styles/colores'
import { rubroPorSlug } from '../data/rubros'
import { urlFicha } from './presentacion'
import type { Socio } from './ficha/vista'

const opcionesQr = {
  errorCorrectionLevel: 'M' as const,
  margin: 2,
  color: { dark: COLOR_TEXTO, light: COLOR_BLANCO }
}

/** El QR apunta al link corto de la ficha. */
export function qrSvg(slug: string): Promise<string> {
  return QRCode.toString(urlFicha(slug), { ...opcionesQr, type: 'svg' })
}

export function qrPng(slug: string): Promise<Buffer> {
  return QRCode.toBuffer(urlFicha(slug), { ...opcionesQr, type: 'png', width: 1024 })
}

const escapar = (v: string) =>
  v
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1')

/** vCard 3.0: lo que entienden Android e iPhone. Solo los datos que existen. */
export function vcard(s: Socio): string {
  const lineas = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapar(s.nombre)}`,
    `ORG:${escapar(s.nombre)}`,
    `CATEGORIES:${escapar(rubroPorSlug(s.rubro).nombre)}`
  ]
  if (s.telefono) lineas.push(`TEL;TYPE=${s.telefono.whatsapp ? 'CELL' : 'WORK'}:${s.telefono.llamar}`)
  if (s.email) lineas.push(`EMAIL;TYPE=WORK:${s.email}`)
  if (s.web) lineas.push(`URL:${s.web}`)
  if (s.ciudad) lineas.push(`ADR;TYPE=WORK:;;${escapar(s.barrio ?? '')};${escapar(s.ciudad)};;;Paraguay`)
  lineas.push(`NOTE:${escapar(`${s.socia ? 'Socio Asomipymes. ' : ''}${urlFicha(s.slug)}`)}`, 'END:VCARD')
  return `${lineas.join('\r\n')}\r\n`
}
