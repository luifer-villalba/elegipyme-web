/**
 * Horarios de la ficha: las filas que se leen sin JS y el "abierto ahora" de la isla.
 * No importa nada de Node: lo usa el navegador.
 */
import type { Horarios } from './esquema'

const DIAS = ['lu', 'ma', 'mi', 'ju', 'vi', 'sa', 'do'] as const
const NOMBRES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const DIA = 24 * 60
const SEMANA = 7 * DIA

/** "06:00" → 360 minutos. */
const minutos = (h: string): number => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))

/** 360 → "6:00". La hora sin cero adelante, como se dice. */
function hora(m: number): string {
  const enElDia = ((m % DIA) + DIA) % DIA
  return `${Math.floor(enElDia / 60)}:${String(enElDia % 60).padStart(2, '0')}`
}

const mayuscula = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/** Franjas de la semana en minutos desde el lunes 0:00. La que cierra antes de abrir sigue al día siguiente. */
function franjasDeLaSemana(horarios: Horarios): { desde: number; hasta: number }[] {
  return DIAS.flatMap((d, i) =>
    (horarios[d] ?? []).map((f) => {
      const desde = i * DIA + minutos(f.abre)
      let hasta = i * DIA + minutos(f.cierra)
      if (hasta <= desde) hasta += DIA
      return { desde, hasta }
    })
  )
}

/**
 * Paraguay quedó en UTC−3 todo el año desde octubre de 2024 (sin horario de invierno).
 * Se calcula con ese desfase fijo y no con Intl: un navegador o WebView con datos de
 * zona horaria viejos todavía pondría UTC−4 de marzo a octubre y erraría una hora.
 */
const DESFASE_PARAGUAY = -3 * 60

/** Minutos desde el lunes 0:00 en la hora de Asunción, o undefined si la fecha no sirve. */
function minutoDeLaSemana(ahora: Date): number | undefined {
  const ms = ahora.getTime()
  if (!Number.isFinite(ms)) return undefined
  const local = new Date(ms + DESFASE_PARAGUAY * 60_000)
  // getUTCDay: 0 es domingo; acá 0 es lunes.
  const dia = (local.getUTCDay() + 6) % 7
  return dia * DIA + local.getUTCHours() * 60 + local.getUTCMinutes()
}

/** El día de hoy en Asunción, de 0 (lunes) a 6 (domingo), o undefined si la fecha no sirve. */
export function diaDeHoy(ahora: Date): number | undefined {
  const m = minutoDeLaSemana(ahora)
  return m === undefined ? undefined : Math.floor(m / DIA)
}

/**
 * ¿Está abierto ahora, en Asunción? undefined si no hay horarios o no se puede decidir:
 * mejor no decir nada que mentir.
 */
export function estadoAhora(
  horarios: Horarios | undefined,
  ahora: Date
): { abierto: boolean; texto: string } | undefined {
  if (!horarios) return undefined
  const franjas = franjasDeLaSemana(horarios)
  if (franjas.length === 0) return undefined
  const t = minutoDeLaSemana(ahora)
  if (t === undefined) return undefined

  // Cada franja también una semana antes y una después, para la que cruza del domingo al lunes.
  const todas = franjas.flatMap((f) => [-SEMANA, 0, SEMANA].map((s) => ({ desde: f.desde + s, hasta: f.hasta + s })))

  const actual = todas.find((f) => f.desde <= t && t < f.hasta)
  if (actual) {
    // Si otra franja empieza justo cuando termina esta, sigue abierto hasta el final de esa.
    // Abierto toda la semana sin corte: no hay hora de cierre que decir.
    const empalme = (h: number) => todas.find((f) => f.desde <= h && h < f.hasta)
    let hasta = actual.hasta
    for (let sig = empalme(hasta); sig && hasta - t < SEMANA; sig = empalme(hasta)) hasta = sig.hasta
    if (hasta - t >= SEMANA) return undefined
    return { abierto: true, texto: `Abierto · cierra a las ${hora(hasta)}` }
  }

  const proxima = Math.min(...todas.filter((f) => f.desde > t).map((f) => f.desde))
  const dias = Math.floor(proxima / DIA) - Math.floor(t / DIA)
  const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `el ${NOMBRES[Math.floor(proxima / DIA) % 7]}`
  return { abierto: false, texto: `Cerrado · abre ${cuando} a las ${hora(proxima)}` }
}

/** Siete filas de lunes a domingo para la tabla de horarios. Sin ningún horario, ninguna fila. */
export function filasHorario(horarios: Horarios | undefined): { dia: string; texto: string }[] {
  if (!horarios || !DIAS.some((d) => (horarios[d]?.length ?? 0) > 0)) return []
  return DIAS.map((d, i) => {
    const franjas = (horarios[d] ?? []).map((f) => {
      const texto = `${hora(minutos(f.abre))} a ${hora(minutos(f.cierra))}`
      return minutos(f.cierra) < minutos(f.abre) ? `${texto} (del día siguiente)` : texto
    })
    return { dia: mayuscula(NOMBRES[i]), texto: franjas.length ? enLista(franjas) : 'Cerrado' }
  })
}

/** ["a", "b", "c"] → "a, b y c". */
export function enLista(partes: string[]): string {
  if (partes.length <= 1) return partes.join('')
  return `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
}

/**
 * La semana en pocas líneas, para leer sin JS: "Lunes a viernes: 6:00 a 19:00".
 * Junta los días seguidos con el mismo horario y no nombra los cerrados.
 */
export function resumenSemana(horarios: Horarios | undefined): string[] {
  const filas = filasHorario(horarios)
  const grupos: { desde: number; hasta: number; texto: string }[] = []
  filas.forEach((f, i) => {
    if (f.texto === 'Cerrado') return
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.hasta === i - 1 && ultimo.texto === f.texto) ultimo.hasta = i
    else grupos.push({ desde: i, hasta: i, texto: f.texto })
  })
  return grupos.map(({ desde, hasta, texto }) => {
    const dias =
      desde === hasta ? filas[desde].dia : `${filas[desde].dia} ${hasta - desde === 1 ? 'y' : 'a'} ${NOMBRES[hasta]}`
    return `${dias}: ${texto}`
  })
}
