/**
 * El mensaje de WhatsApp de "Armá tu pedido" y su link.
 * No importa nada de Node (ni config.ts): lo usa la isla del pedido.
 */

const SALUDO = 'Hola, te encontré en Entre Pymes.'

/** Sin items pregunta en general; con items, uno por renglón. */
export function mensajePedido(items: string[]): string {
  if (items.length === 0) return `${SALUDO} Quiero consultar por sus productos.`
  return `${SALUDO} Quiero consultar por:\n${items.map((i) => `- ${i}`).join('\n')}`
}

/** Link de wa.me con el mensaje codificado entero (comillas, & y saltos de línea incluidos). */
export function linkWhatsApp(numero: string, mensaje: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
}

/** 18000 → "Gs. 18.000": punto de miles, como se escribe en Paraguay. */
export function guaranies(monto: number): string {
  return `Gs. ${String(Math.round(monto)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
}
