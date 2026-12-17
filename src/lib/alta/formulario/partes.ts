import { pasoDelCampo } from './pasos'

export const PARTES = [
  'Identidad',
  'Qué ofrecés',
  'Fotos',
  'Pyme a pyme',
  'Dónde y cuándo',
  'Cómo comprar',
  'Confianza'
] as const

export const TEXTO_PARTES = (hechas: number) => `Tu ficha tiene ${hechas} de 7 partes`

type Ficha = Record<string, unknown>

const lleno = (v: unknown): boolean => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : !!v)
const cantidad = (v: unknown): number => (Array.isArray(v) ? v.length : 0)

function tieneHorarios(f: Ficha): boolean {
  const h = f.horarios
  if (!h || typeof h !== 'object') return false
  return Object.values(h).some((turnos) => Array.isArray(turnos) && turnos.length > 0)
}

function tieneWhatsapp(f: Ficha): boolean {
  const w = f.whatsapp
  if (w && typeof w === 'object') return lleno((w as Record<string, unknown>).whatsapp)
  return lleno(w)
}

/** Los horarios solo se piden a quien atiende en local o con cita; para el resto cuentan como completos. */
function pideHorarios(f: Ficha): boolean {
  const a = f.atencion
  return Array.isArray(a) && (a.includes('local') || a.includes('cita'))
}

const REGLAS: Record<(typeof PARTES)[number], (f: Ficha, fotos: number) => boolean> = {
  Identidad: (f) => lleno(f.nombre) && lleno(f.logo) && lleno(f.frase) && lleno(f.rubro),
  'Qué ofrecés': (f) =>
    cantidad(f.productos) >= 3 && typeof f.descripcion === 'string' && f.descripcion.trim().length >= 80,
  Fotos: (_f, fotos) => fotos >= 2,
  'Pyme a pyme': (f) => lleno(f.vendeA) && typeof f.factura === 'boolean',
  'Dónde y cuándo': (f) => lleno(f.ciudad) && lleno(f.cobertura) && (!pideHorarios(f) || tieneHorarios(f)),
  'Cómo comprar': (f) => tieneWhatsapp(f) && lleno(f.pagos) && lleno(f.envio),
  Confianza: (f) => lleno(f.desde)
}

export function partesHechas(f: Ficha, fotos: number): { hechas: number; total: 7; faltan: string[] } {
  const faltan = PARTES.filter((p) => !REGLAS[p](f, fotos))
  return { hechas: PARTES.length - faltan.length, total: 7, faltan }
}

const SUGERENCIAS: { campo: string; texto: string; falta: (f: Ficha, fotos: number) => boolean }[] = [
  {
    campo: 'horarios',
    texto: 'Agregá tus horarios y la gente va a ver "Abierto ahora".',
    falta: (f) => pideHorarios(f) && !tieneHorarios(f)
  },
  {
    campo: 'fotos',
    texto: 'Subí al menos 2 fotos de tus trabajos: muestran lo que hacés mejor que cualquier texto.',
    falta: (_f, fotos) => fotos < 2
  },
  { campo: 'pagos', texto: 'Contá cómo cobrás y te escriben ya sabiendo cómo pagar.', falta: (f) => !lleno(f.pagos) },
  {
    campo: 'precios',
    texto: 'Poné algún precio "desde" y te escriben quienes ya saben cuánto sale.',
    falta: (f) => !lleno(f.precios)
  },
  { campo: 'desde', texto: 'Contá desde qué año trabajás.', falta: (f) => !lleno(f.desde) },
  {
    campo: 'busca',
    texto: 'Contá qué buscás comprar y otras pymes te pueden ofrecer.',
    falta: (f) => !lleno(f.busca)
  }
]

export function sugerencias(f: Ficha, fotos: number): { campo: string; paso: number; texto: string }[] {
  return SUGERENCIAS.filter((s) => s.falta(f, fotos))
    .slice(0, 3)
    .map((s) => ({ campo: s.campo, paso: pasoDelCampo(s.campo) ?? 1, texto: s.texto }))
}
