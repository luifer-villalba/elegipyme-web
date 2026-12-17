/**
 * Etiquetas de las opciones de la ficha. Un Record por enum de fichaSchema:
 * si se agrega una opción y falta su texto, `pnpm check` avisa.
 * No importa nada de Node: lo usan las islas.
 */
import type { Ficha } from './esquema'

type Opcion<K extends keyof Ficha> = NonNullable<Ficha[K]> extends readonly (infer T)[] ? T : NonNullable<Ficha[K]>

export const TEXTO_VENDE_A: Record<Opcion<'vendeA'>, string> = {
  consumidor: 'Consumidor final',
  empresas: 'Empresas',
  mayoristas: 'Mayoristas',
  revendedores: 'Revendedores',
  estado: 'Estado'
}

export const TEXTO_ATENCION: Record<Opcion<'atencion'>, string> = {
  local: 'En el local',
  cita: 'Con cita',
  envios: 'Con envíos',
  domicilio: 'A domicilio',
  online: 'En línea'
}

export const TEXTO_ENVIO: Record<Opcion<'envio'>, string> = {
  no: 'Sin envío',
  propio: 'Envío propio',
  encomienda: 'Por encomienda',
  retiro: 'Retiro en el local'
}

export const TEXTO_PAGOS: Record<Opcion<'pagos'>, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  qr: 'Pago con QR',
  billetera: 'Billetera electrónica'
}

export const TEXTO_CAPACIDAD: Record<Opcion<'capacidad'>, string> = {
  solo: 'Una persona',
  '2-5': 'De 2 a 5 personas',
  '6-20': 'De 6 a 20 personas',
  'mas-20': 'Más de 20 personas'
}
