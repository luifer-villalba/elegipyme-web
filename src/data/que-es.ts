// Contenido único de «Qué es Entre Pymes»: lo usan /que-es y /prensa.
// Solo afirma lo que está en docs/claims.md.
import { GRATIS, SITE_NAME } from '../config'
import type { ICONOS } from '../components/iconos'
import { LICENCIA } from '../lib/datos-abiertos/ficha-publica'

export const HECHOS = [
  'Es gratis para siempre, para cualquier pyme.',
  'Se le escribe a la pyme directo por WhatsApp, sin intermediarios.',
  'No hace falta registrarse para buscar ni para escribir.',
  'Cualquiera puede cargar una pyme, sea suya o no. Se revisa antes de publicarse.',
  'Quien es dueño de un negocio puede pedir un cambio o la baja de su ficha.',
  'Los datos públicos del directorio son abiertos (CC BY 4.0).'
]

// TODO (D-045): falta la frase de quién hace Entre Pymes en docs/claims.md. Cuando el dueño la confirme,
// se suma acá como una pregunta más y entra sola a /que-es, al JSON-LD y a llms.txt.
export interface Pregunta {
  /** Ancla en /que-es (por ejemplo /que-es#licencia). */
  id: string
  /** Ícono de línea que va al lado de la pregunta (D-057, sin emojis). */
  icono: keyof typeof ICONOS
  pregunta: string
  /** Texto plano: va también al JSON-LD y a llms.txt. */
  respuesta: string
}

export const PREGUNTAS: Pregunta[] = [
  {
    id: 'que-es',
    icono: 'buscar',
    pregunta: `¿Qué es ${SITE_NAME}?`,
    respuesta:
      'Un directorio de pymes de Paraguay: buscás por lo que vende cada una y le escribís directo por WhatsApp, sin intermediarios.'
  },
  {
    id: 'gratis',
    icono: 'regalo',
    pregunta: '¿Cuánto cuesta?',
    respuesta: `Nada. ${GRATIS}. Para buscar y escribir no hace falta registrarse.`
  },
  {
    id: 'ficha',
    icono: 'tienda',
    pregunta: '¿Cómo se arma una ficha?',
    // TODO: falta el plazo de publicación (como en /sumate).
    respuesta:
      'Cualquiera puede cargarla: la pyme misma o alguien que la conoce. Se completa el formulario (lleva unos 10 minutos) y se revisa antes de publicarse. Al publicarse tiene link corto, botón de WhatsApp, QR y cartel A5 para imprimir.'
  },
  {
    id: 'datos',
    icono: 'carpeta',
    pregunta: '¿De dónde salen los datos?',
    respuesta:
      'Lo que dice cada ficha lo carga la pyme o alguien que la conoce, y se revisa antes de publicarse. Cada ficha dice si la pyme es socia de Asomipymes.'
  },
  {
    id: 'cambios',
    icono: 'lapiz',
    pregunta: '¿Mi negocio ya está y quiero cambiar algo?',
    respuesta: 'Al final de la ficha tocá “¿Es tu negocio?” y pedí un cambio o que la saquemos.'
  },
  {
    id: 'licencia',
    icono: 'catalogo',
    pregunta: '¿Puedo usar los datos?',
    respuesta: `Sí. Los datos públicos del directorio son abiertos, con licencia ${LICENCIA.nombre}: nombrá a ${SITE_NAME} y enlazá la ficha.`
  }
]
