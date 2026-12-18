/**
 * Motor del buscador: Orama en el navegador (y en los tests, en Node).
 *
 * Reglas (criterio de aceptación del proyecto):
 * - Busca en nombre, servicios, especialidad, descripción, descripción larga y
 *   rubro, con los pesos de PESOS.
 * - Normaliza tildes y mayúsculas, ignora palabras vacías y saca plurales
 *   simples (aros → aro, collares → collar).
 * - Coincide por palabra completa o por inicio de palabra: la consulta tiene
 *   que tener al menos 4 letras y la palabra del socio puede tener hasta 3 más
 *   (remera → remeras sí; "aro" → "aroma" no; "plata" → "plataforma" no).
 * - Sinónimos, alias y relacionados en src/data/sinonimos.json.
 * - Errores de tipeo: si una palabra no aparece en ningún socio, se corrige
 *   por la más parecida del vocabulario y se avisa.
 * - Varias palabras: tienen que estar todas. Si así no hay nada, las que
 *   cumplen todas menos una.
 *
 * Por qué cada término se indexa con "~" al final: Orama busca por prefijo
 * ("aro" encontraría "aroma"). Con la marca, "aro~" solo encuentra "aro~", y
 * el inicio de palabra lo decide este módulo con su propia regla.
 */
import { create, insertMultiple, search, type AnyOrama } from '@orama/orama'
import { PALABRAS_VACIAS, distancia, normalizar, palabras, raiz } from '../texto'
import { type CampoIndexado, type DocBusqueda, PESOS } from './campos'

export interface Sinonimos {
  sinonimos: Record<string, string[]>
  alias: Record<string, string>
  relacionados: Record<string, string[]>
}

export interface Hit {
  id: string
  score: number
}

export interface Respuesta {
  /** Palabras que se buscaron, ya sin palabras vacías. */
  terminos: string[]
  resultados: Hit[]
  /** true si ninguna cumplía todas las palabras y se muestran las que cumplen todas menos una. */
  parcial: boolean
  /** "También te puede servir": coincidencias por sinónimo débil, sin repetir resultados. */
  relacionados: Hit[]
  /** Si se corrigió el tipeo: la consulta corregida ("joyas" para "jollas"). */
  correccion?: string
  /** Correcciones posibles para mostrar como "¿Quisiste decir…?". */
  sugerencias: string[]
  /** Términos del índice que coincidieron: para resaltar. */
  resaltar: string[]
}

const MARCA = '~'
const PREFIJO_MINIMO = 4
const PREFIJO_EXTRA_MAXIMO = 3
const MAX_RELACIONADOS = 6
const CAMPOS = Object.keys(PESOS) as CampoIndexado[]

/** Raíces indexables de un texto: sin palabras vacías. */
function raicesDe(texto: string): string[] {
  return palabras(texto)
    .filter((p) => !PALABRAS_VACIAS.has(p))
    .map(raiz)
}

/** Distancia de tipeo que se tolera según el largo de la palabra. */
function toleranciaPara(palabra: string): number {
  if (palabra.length <= 3) return 0
  if (palabra.length <= 5) return 1
  return 2
}

/** Una alternativa de búsqueda: una palabra (una raíz) o una frase (varias raíces que tienen que estar todas). */
type Alternativa = string[]

interface Grupo {
  palabra: string
  alternativas: Alternativa[]
  /** Claves de sinonimos.json a las que pertenece, para buscar sus relacionados. */
  claves: string[]
}

export interface Motor {
  buscar(consulta: string): Respuesta
  documento(id: string): DocBusqueda | undefined
  /** Palabras conocidas que empiezan con `inicio`, las más usadas primero. Para las sugerencias al escribir. */
  completar(inicio: string, max?: number): string[]
  total: number
}

export function crearMotor(docs: DocBusqueda[], dic: Sinonimos): Motor {
  // Vocabulario: raíces del índice y, para corregir tipeo, las palabras tal como aparecen.
  const vocabulario = new Set<string>()
  const superficies = new Map<string, { raiz: string; veces: number }>()
  const contar = (p: string, peso = 1) => {
    const r = raiz(p)
    const actual = superficies.get(p)
    superficies.set(p, { raiz: r, veces: (actual?.veces ?? 0) + peso })
  }
  for (const d of docs) {
    for (const campo of CAMPOS) {
      for (const p of palabras(d[campo]).filter((x) => !PALABRAS_VACIAS.has(x))) {
        vocabulario.add(raiz(p))
        contar(p)
      }
    }
  }

  // Sinónimos: grupos de alternativas por clave. También van al vocabulario de corrección.
  const grupos = Object.entries(dic.sinonimos).map(([clave, lista]) => {
    for (const p of [clave, ...lista]) for (const w of palabras(p)) contar(w, w === normalizar(clave) ? 3 : 2)
    return { clave: normalizar(clave), alternativas: [clave, ...lista].map(raicesDe) }
  })
  const alias = new Map(Object.entries(dic.alias).map(([de, a]) => [normalizar(de), normalizar(a)]))
  const aliasFrases = [...alias].filter(([de]) => de.includes(' '))
  const aliasPalabras = new Map([...alias].filter(([de]) => !de.includes(' ')).map(([de, a]) => [raiz(de), a]))
  for (const [, a] of alias) for (const w of palabras(a)) contar(w, 1)
  const relacionadosPorClave = new Map(Object.entries(dic.relacionados).map(([k, v]) => [normalizar(k), v]))

  const db: AnyOrama = create({
    schema: Object.fromEntries(CAMPOS.map((c) => [c, 'string'])) as Record<CampoIndexado, 'string'>,
    components: {
      tokenizer: {
        language: 'spanish',
        normalizationCache: new Map(),
        // Al indexar (con prop) se normaliza y se marca; al buscar, el término ya viene listo.
        tokenize: (texto: string, _idioma?: string, prop?: string) =>
          prop ? raicesDe(texto).map((r) => r + MARCA) : texto.split(' ').filter(Boolean)
      }
    }
  })
  insertMultiple(
    db,
    docs.map((d) => Object.fromEntries([['id', d.id], ...CAMPOS.map((c) => [c, d[c]])]))
  )
  const porId = new Map(docs.map((d) => [d.id, d]))
  // Mismo puntaje (a 4 decimales): primero la ficha más completa (D-009); después, el id.
  const redondo = (n: number) => Math.round(n * 1e4)
  const porRelevancia = (x: { id: string; score: number }, y: { id: string; score: number }) =>
    redondo(y.score) - redondo(x.score) ||
    (porId.get(y.id)?.completitud ?? 0) - (porId.get(x.id)?.completitud ?? 0) ||
    x.id.localeCompare(y.id)

  /** Términos del índice que acepta una raíz: ella misma o, si tiene 4 letras o más, palabras que empiezan igual. */
  function expandir(r: string): string[] {
    const salida = vocabulario.has(r) ? [r] : []
    if (r.length >= PREFIJO_MINIMO) {
      for (const t of vocabulario) {
        if (t !== r && t.startsWith(r) && t.length - r.length <= PREFIJO_EXTRA_MAXIMO) salida.push(t)
      }
    }
    return salida
  }

  function buscarTerminos(terminos: string[]): Map<string, number> {
    const puntajes = new Map<string, number>()
    if (terminos.length === 0) return puntajes
    const r = search(db, {
      term: terminos.map((t) => t + MARCA).join(' '),
      properties: CAMPOS,
      boost: PESOS,
      threshold: 1,
      limit: docs.length
    }) as { hits: { id: string; score: number }[] }
    for (const h of r.hits) puntajes.set(h.id, h.score)
    return puntajes
  }

  /** Puntajes de un grupo: la suma de sus alternativas (una frase exige todas sus palabras). */
  function buscarGrupo(g: Grupo, usados: Set<string>): Map<string, number> {
    const total = new Map<string, number>()
    const sueltas = g.alternativas.filter((a) => a.length === 1).flatMap((a) => expandir(a[0]))
    const sumar = (m: Map<string, number>) => {
      for (const [id, s] of m) total.set(id, (total.get(id) ?? 0) + s)
    }
    for (const t of sueltas) usados.add(t)
    sumar(buscarTerminos([...new Set(sueltas)]))
    for (const frase of g.alternativas.filter((a) => a.length > 1)) {
      const partes = frase.map((r) => expandir(r))
      if (partes.some((p) => p.length === 0)) continue
      const mapas = partes.map((p) => buscarTerminos(p))
      const [primero, ...resto] = mapas
      const inter = new Map([...primero].filter(([id]) => resto.every((m) => m.has(id))))
      for (const [id] of inter)
        inter.set(
          id,
          mapas.reduce((acc, m) => acc + (m.get(id) ?? 0), 0)
        )
      if (inter.size > 0) for (const p of partes) for (const t of p) usados.add(t)
      sumar(inter)
    }
    return total
  }

  function armarGrupo(palabra: string): Grupo {
    const destino = aliasPalabras.get(raiz(palabra))
    const base = raicesDe(destino ?? palabra)
    const alternativas: Alternativa[] = [base]
    const claves: string[] = []
    for (const g of grupos) {
      const pertenece = g.alternativas.some((a) => a.join(' ') === base.join(' '))
      if (pertenece) {
        claves.push(g.clave)
        for (const a of g.alternativas) if (!alternativas.some((x) => x.join(' ') === a.join(' '))) alternativas.push(a)
      }
    }
    return { palabra, alternativas, claves }
  }

  /** Palabra del vocabulario más parecida, o undefined. */
  function corregir(palabra: string): string | undefined {
    const max = toleranciaPara(palabra)
    if (max === 0) return undefined
    let mejor: { p: string; d: number; veces: number } | undefined
    for (const [p, { veces }] of superficies) {
      if (Math.abs(p.length - palabra.length) > max) continue
      const d = distancia(palabra, p)
      if (d === 0 || d > max) continue
      if (!mejor || d < mejor.d || (d === mejor.d && veces > mejor.veces)) mejor = { p, d, veces }
    }
    return mejor?.p
  }

  function buscar(consulta: string): Respuesta {
    let texto = normalizar(consulta)
    for (const [de, a] of aliasFrases) texto = texto.replace(new RegExp(`\\b${de}\\b`, 'g'), a)
    const todas = palabras(texto)
    const sinVacias = todas.filter((p) => !PALABRAS_VACIAS.has(p))
    const terminos = sinVacias.length > 0 ? sinVacias : todas
    const vacia: Respuesta = {
      terminos,
      resultados: [],
      parcial: false,
      relacionados: [],
      sugerencias: [],
      resaltar: []
    }
    if (terminos.length === 0) return vacia

    const usados = new Set<string>()
    const corregidas: string[] = []
    let huboCorreccion = false
    const gruposConsulta = terminos.map((p) => {
      let g = armarGrupo(p)
      let m = buscarGrupo(g, usados)
      // Una palabra del diccionario (plomero) está bien escrita aunque ningún socio la use:
      // no se corrige, y quedan sus relacionados.
      const conocida = g.claves.length > 0 || aliasPalabras.has(raiz(p))
      if (m.size === 0 && !conocida) {
        const c = corregir(p)
        if (c) {
          huboCorreccion = true
          g = armarGrupo(c)
          m = buscarGrupo(g, usados)
          corregidas.push(c)
          return { g, m }
        }
      }
      corregidas.push(p)
      return { g, m }
    })

    const cuantos = gruposConsulta.length
    const sumaPara = (minimo: number) => {
      const acumulado = new Map<string, { score: number; grupos: number }>()
      for (const { m } of gruposConsulta) {
        for (const [id, s] of m) {
          const a = acumulado.get(id) ?? { score: 0, grupos: 0 }
          acumulado.set(id, { score: a.score + s, grupos: a.grupos + 1 })
        }
      }
      return [...acumulado]
        .filter(([, a]) => a.grupos >= minimo)
        .map(([id, a]) => ({ id, score: a.score }))
        .sort(porRelevancia)
    }
    let resultados = sumaPara(cuantos)
    let parcial = false
    if (resultados.length === 0 && cuantos >= 2) {
      resultados = sumaPara(cuantos - 1)
      parcial = resultados.length > 0
    }

    const vistos = new Set(resultados.map((r) => r.id))
    const relacionadosTerminos = gruposConsulta
      .flatMap(({ g }) => g.claves.flatMap((k) => relacionadosPorClave.get(k) ?? []))
      .flatMap(raicesDe)
      .flatMap(expandir)
    const relacionados = [...buscarTerminos([...new Set(relacionadosTerminos)])]
      .filter(([id]) => !vistos.has(id))
      .map(([id, score]) => ({ id, score }))
      .sort(porRelevancia)
      .slice(0, MAX_RELACIONADOS)

    const correccion = huboCorreccion && resultados.length > 0 ? corregidas.join(' ') : undefined
    const sugerencias = huboCorreccion ? [corregidas.join(' ')] : []

    return { terminos, resultados, parcial, relacionados, correccion, sugerencias, resaltar: [...usados] }
  }

  const completar = (inicio: string, max = 3): string[] => {
    const n = normalizar(inicio).trim()
    if (!n) return []
    return [...superficies]
      .filter(([p]) => p.startsWith(n) && p !== n)
      .sort((a, b) => b[1].veces - a[1].veces || a[0].length - b[0].length)
      .slice(0, max)
      .map(([p]) => p)
  }

  return { buscar, documento: (id) => porId.get(id), completar, total: docs.length }
}

export interface Tramo {
  texto: string
  marcado: boolean
}

/** Parte un texto en tramos para resaltar las palabras que coincidieron (sin tocar el texto original). */
export function resaltar(texto: string, terminos: Iterable<string>): Tramo[] {
  const set = new Set(terminos)
  if (set.size === 0 || !texto) return texto ? [{ texto, marcado: false }] : []
  const tramos: Tramo[] = []
  const re = /[\p{L}\p{N}]+/gu
  let ultimo = 0
  for (const m of texto.matchAll(re)) {
    const p = normalizar(m[0])
    if (!PALABRAS_VACIAS.has(p) && set.has(raiz(p))) {
      if (m.index > ultimo) tramos.push({ texto: texto.slice(ultimo, m.index), marcado: false })
      tramos.push({ texto: m[0], marcado: true })
      ultimo = m.index + m[0].length
    }
  }
  if (ultimo < texto.length) tramos.push({ texto: texto.slice(ultimo), marcado: false })
  return tramos
}
