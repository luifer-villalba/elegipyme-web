/**
 * HTML de los pedidos de cambio o baja en el panel /admin, armado en el navegador.
 * Todo dato del pedido pasa por esc(). Sin imports de Node: lo usa la isla src/islands/panel/.
 */
import { esc } from '../../islands/tarjeta-html'
import { fechaCorta } from '../alta/panel/vista-panel'

export interface FilaPedido {
  id: string
  slug: string
  motivo: string
  mensaje: string | null
  /** WhatsApp como +595… o email en minúscula (ver limpiarContacto). Privado. */
  contacto: string
  estado: 'nuevo' | 'atendido'
  creado: string
  /** Id de la ficha en el panel; null si ya no hay una con ese slug. */
  ficha: string | null
  nombre: string | null
}

export const ETIQUETA_MOTIVO: Record<string, string> = {
  cambio: 'Pide un cambio',
  baja: 'Pide la baja',
  otro: 'Otra cosa'
}

/** Link para escribirle a quien pidió: wa.me si es un número, mailto si es un email. */
export function linkContacto(contacto: string): string | undefined {
  if (contacto.includes('@')) return `mailto:${contacto}`
  const digitos = contacto.replace(/\D/g, '')
  return digitos ? `https://wa.me/${digitos}` : undefined
}

/** Una tarjeta por pedido: pyme, motivo, mensaje, contacto, fecha y los botones. */
export function pedidoHtml(p: FilaPedido): string {
  const link = linkContacto(p.contacto)
  const contacto = link
    ? `<a class="font-semibold text-accion-texto underline" href="${esc(link)}" target="_blank" rel="noopener">${esc(p.contacto)}</a>`
    : esc(p.contacto)
  const meta = [ETIQUETA_MOTIVO[p.motivo] ?? p.motivo, fechaCorta(p.creado), p.estado === 'atendido' ? 'Atendido' : '']
    .filter(Boolean)
    .map((t) => esc(t))
  const botones = [
    p.ficha
      ? `<button type="button" class="boton boton-secundario" data-abrir="${esc(p.ficha)}">Abrir ficha</button>`
      : '',
    p.estado === 'nuevo'
      ? `<button type="button" class="boton boton-principal" data-atender="${esc(p.id)}">Marcar atendido</button>`
      : ''
  ].filter(Boolean)
  return `<li class="tarjeta flex flex-col gap-2 p-4" data-pedido="${esc(p.id)}">
<span class="font-display text-lg font-bold">${esc(p.nombre ?? p.slug)}</span>
<span class="text-sm font-semibold">${meta.join(' · ')}</span>
${p.mensaje ? `<p class="whitespace-pre-line break-words">${esc(p.mensaje)}</p>` : ''}
<p class="break-words text-sm">Contacto: ${contacto}</p>
${botones.length ? `<div class="flex flex-wrap gap-2">${botones.join('')}</div>` : ''}
</li>`
}
