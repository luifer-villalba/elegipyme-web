/**
 * Ciudades para el selector de "¿Llega a tu ciudad?" y la cobertura "Asunción y todo Central".
 * No importa nada de Node: lo usa la isla.
 */

/** Asunción y las 19 ciudades del departamento Central. */
export const CIUDADES_CENTRAL: readonly string[] = [
  'Asunción',
  'Areguá',
  'Capiatá',
  'Fernando de la Mora',
  'Guarambaré',
  'Itá',
  'Itauguá',
  'J. Augusto Saldívar',
  'Lambaré',
  'Limpio',
  'Luque',
  'Mariano Roque Alonso',
  'Nueva Italia',
  'Ñemby',
  'San Antonio',
  'San Lorenzo',
  'Villa Elisa',
  'Villeta',
  'Ypacaraí',
  'Ypané'
]

/** Capitales de los otros departamentos (la de Central, Areguá, ya está arriba). */
const CAPITALES: readonly string[] = [
  'Concepción',
  'San Pedro del Ycuamandiyú',
  'Caacupé',
  'Villarrica',
  'Coronel Oviedo',
  'Caazapá',
  'Encarnación',
  'San Juan Bautista',
  'Paraguarí',
  'Ciudad del Este',
  'Pedro Juan Caballero',
  'Pilar',
  'Salto del Guairá',
  'Villa Hayes',
  'Filadelfia',
  'Fuerte Olimpo'
]

/** Todas las del selector, en orden alfabético. */
export const CIUDADES: readonly string[] = [...CIUDADES_CENTRAL, ...CAPITALES].sort((a, b) => a.localeCompare(b, 'es'))
