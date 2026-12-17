/**
 * Lógica de los pasos 4 y 5 que no toca el DOM: horarios por día, plantillas,
 * cobertura y los pasos para pedir. La usan donde.ts y contacto.ts.
 */
import type { Cobertura, Horarios } from '../../lib/ficha/esquema'

export const DIAS = [
  ['lu', 'Lunes'],
  ['ma', 'Martes'],
  ['mi', 'Miércoles'],
  ['ju', 'Jueves'],
  ['vi', 'Viernes'],
  ['sa', 'Sábado'],
  ['do', 'Domingo']
] as const

export type Dia = (typeof DIAS)[number][0]

/** Una fila del formulario: si abre ese día y de qué hora a qué hora ("08:00"). */
export interface FilaHorario {
  dia: Dia
  abre: boolean
  desde: string
  hasta: string
}

export const PLANTILLAS: { texto: string; dias: Dia[]; desde: string; hasta: string }[] = [
  { texto: 'Lunes a viernes de 8 a 17', dias: ['lu', 'ma', 'mi', 'ju', 'vi'], desde: '08:00', hasta: '17:00' },
  { texto: 'Lunes a sábado de 8 a 18', dias: ['lu', 'ma', 'mi', 'ju', 'vi', 'sa'], desde: '08:00', hasta: '18:00' },
  { texto: 'Todos los días', dias: ['lu', 'ma', 'mi', 'ju', 'vi', 'sa', 'do'], desde: '08:00', hasta: '18:00' }
]

/** Aplica una plantilla: los días de la plantilla abren con su horario, el resto queda cerrado. */
export function aplicarPlantilla(i: number): FilaHorario[] {
  const p = PLANTILLAS[i]
  return DIAS.map(([dia]) =>
    p?.dias.includes(dia)
      ? { dia, abre: true, desde: p.desde, hasta: p.hasta }
      : { dia, abre: false, desde: '', hasta: '' }
  )
}

/**
 * Filas → horarios de la ficha. Un día que abre con alguna hora vacía va igual,
 * para que el esquema lo marque; ningún día abierto → undefined.
 */
export function horariosDeFilas(filas: FilaHorario[]): Horarios | undefined {
  const h: Horarios = {}
  for (const f of filas) {
    if (!f.abre) continue
    h[f.dia] = [{ abre: f.desde, cierra: f.hasta }]
  }
  return Object.keys(h).length ? h : undefined
}

export function filasDeHorarios(h: Horarios | undefined): FilaHorario[] {
  return DIAS.map(([dia]) => {
    const r = h?.[dia]?.[0]
    return r ? { dia, abre: true, desde: r.abre, hasta: r.cierra } : { dia, abre: false, desde: '', hasta: '' }
  })
}

/** Cobertura de la ficha; la lista de ciudades solo va con "varias ciudades". */
export function armarCobertura(tipo: string, ciudades: string[]): Cobertura | undefined {
  if (tipo === 'ciudades') return { tipo, ciudades }
  if (tipo === 'ciudad' || tipo === 'central' || tipo === 'pais') return { tipo }
  return undefined
}

/** Los pasos para pedir, sin los vacíos y sin espacios de más. */
export function pasosDePedido(valores: string[]): string[] {
  return valores.map((v) => v.trim().replace(/\s+/g, ' ')).filter(Boolean)
}

/** "2011" → 2011; vacío → undefined; lo que no es un año queda como NaN para que el esquema lo marque. */
export function leerAnio(texto: string): number | undefined {
  const t = texto.trim()
  if (!t) return undefined
  return /^\d{4}$/.test(t) ? Number(t) : Number.NaN
}
