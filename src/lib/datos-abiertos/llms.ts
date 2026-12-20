/**
 * llms.txt (formato llmstxt.org) y llms-full.txt: la puerta de entrada para IA
 * y el directorio entero en texto. Las fichas de muestra no entran nunca.
 */
import { GRATIS, SITE_NAME, SITE_URL } from '../../config'
import { PREGUNTAS } from '../../data/que-es'
import type { Nota } from '../blog'
import { rubrosConSocios } from '../datos'
import type { Socio } from '../ficha/vista'
import { cabeceraCita, fichaEnMarkdown, fichaPublica, LICENCIA, lineaLicencia } from './ficha-publica'

export interface CiudadLlms {
  slug: string
  nombre: string
  cantidad: number
}

// No dice que todas son socias de Asomipymes (D-015 abre el directorio a cualquier pyme): eso lo marca cada ficha.
const RESUMEN = `> Directorio de pymes de Paraguay: qué ofrece cada una y cómo escribirle directo por WhatsApp, sin intermediarios. Cada ficha dice si la pyme es socia de Asomipymes. ${GRATIS}.`

/** Texto de la pyme como texto de un link: un corchete no puede cerrarlo. */
const textoLink = (t: string): string => t.replace(/[\\[\]]/g, (c) => `\\${c}`)
const pymes = (n: number): string => (n === 1 ? '1 pyme' : `${n} pymes`)
const publicas = (socios: Socio[]): Socio[] => socios.filter((s) => !s.muestra)
const porNombre = (socios: Socio[]): Socio[] => [...socios].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

/** «Qué es Entre Pymes»: el link a /que-es y una línea por pregunta. La usan llms.txt y llms-full.txt. */
export function seccionQueEs(): string[] {
  return [
    `## Qué es ${SITE_NAME}`,
    '',
    `Todo explicado en [Qué es ${SITE_NAME}](${SITE_URL}/que-es).`,
    '',
    ...PREGUNTAS.map((p) => `- ${p.pregunta} ${p.respuesta}`)
  ]
}

/**
 * El texto de /llms.txt. Sin ciudades, no hay sección de ciudades; sin notas, no hay sección de blog.
 * `notas` son solo las publicadas: quien llama nunca pasa borradores.
 */
export function textoLlms(opc: { socios: Socio[]; ciudades: CiudadLlms[]; fecha: Date; notas?: Nota[] }): string {
  const notas = opc.notas ?? []
  const socios = porNombre(publicas(opc.socios))
  const ejemplo = socios[0]
  const lineas = [
    `# ${SITE_NAME}`,
    '',
    RESUMEN,
    '',
    cabeceraCita(opc.fecha),
    '',
    `Los datos públicos del directorio son abiertos, con licencia ${LICENCIA.nombre} (${LICENCIA.url}). Para citar una pyme, nombrá a ${SITE_NAME} y enlazá su ficha.`,
    '',
    ...seccionQueEs(),
    '',
    '## Datos',
    '',
    `- [Todas las fichas en JSON](${SITE_URL}/datos/fichas.json): una entrada por pyme, con fuente, licencia y fecha.`,
    `- [Todo el directorio en texto](${SITE_URL}/llms-full.txt): ficha por ficha, en una sola lectura.`,
    ...(ejemplo
      ? [
          `- Cada ficha en Markdown, en ${SITE_URL}/<slug>.md: por ejemplo, [${textoLink(ejemplo.nombre)}](${SITE_URL}/${ejemplo.slug}.md).`
        ]
      : []),
    '',
    '## Rubros',
    '',
    `- [Todos los rubros](${SITE_URL}/rubro)`,
    ...rubrosConSocios(socios).map((r) => `- [${r.nombre}](${SITE_URL}/rubro/${r.slug}): ${pymes(r.cantidad)}`),
    ...(opc.ciudades.length > 0
      ? [
          '',
          '## Ciudades',
          '',
          ...opc.ciudades.map((c) => `- [${c.nombre}](${SITE_URL}/ciudad/${c.slug}): ${pymes(c.cantidad)}`)
        ]
      : []),
    ...(notas.length > 0
      ? [
          '',
          '## Blog',
          '',
          ...notas.map((n) => `- [${textoLink(n.data.titulo)}](${SITE_URL}/blog/${n.id}): ${n.data.bajada}`)
        ]
      : [])
  ]
  return `${lineas.join('\n')}\n`
}

/** Una ficha dentro de llms-full.txt: sin su cabecera de cita ni su línea de licencia (van una vez arriba) y un nivel más abajo. */
function fichaEnSeccion(s: Socio, fecha: Date): string {
  const cabecera = cabeceraCita(fecha)
  return fichaEnMarkdown(fichaPublica(s), fecha)
    .split('\n')
    .filter((l) => l !== cabecera && l !== lineaLicencia)
    .map((l) => (/^#{1,6} /.test(l) ? `#${l}` : l))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
}

/** El texto de /llms-full.txt: todas las fichas públicas, ordenadas por nombre. */
export function textoLlmsCompleto(socios: Socio[], fecha: Date): string {
  const fichas = porNombre(publicas(socios))
  const lineas = [
    `# ${SITE_NAME}: todas las fichas`,
    '',
    RESUMEN,
    '',
    cabeceraCita(fecha),
    lineaLicencia,
    '',
    `${pymes(fichas.length)}. Cada ficha también está sola en ${SITE_URL}/<slug>.md, y todas juntas en ${SITE_URL}/datos/fichas.json.`,
    '',
    ...seccionQueEs(),
    '',
    ...fichas.flatMap((s) => [fichaEnSeccion(s, fecha), ''])
  ]
  return `${lineas.join('\n').trimEnd()}\n`
}
