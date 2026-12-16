/**
 * Redes sociales de la ficha. Para sumar una red (LinkedIn, YouTube, X…):
 * 1. Agregá la columna en la planilla con el nombre de `columna`.
 * 2. Agregá una entrada acá, con su ícono (un path SVG de 24×24, trazo).
 * Se acepta el link completo o el usuario (@usuario o usuario).
 */
export interface Red {
  clave: string
  nombre: string
  columna: string
  /** Arma la URL a partir del usuario, cuando en la planilla no viene un link. */
  base: string
  /** Dominios que se aceptan como link de esta red. */
  dominios: string[]
  icono: string
}

export const REDES: Red[] = [
  {
    clave: 'instagram',
    nombre: 'Instagram',
    columna: 'Instagram',
    base: 'https://www.instagram.com/',
    dominios: ['instagram.com'],
    icono:
      '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8"/>'
  },
  {
    clave: 'facebook',
    nombre: 'Facebook',
    columna: 'Facebook',
    base: 'https://www.facebook.com/',
    dominios: ['facebook.com', 'fb.com'],
    icono: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>'
  },
  {
    clave: 'tiktok',
    nombre: 'TikTok',
    columna: 'TikTok',
    base: 'https://www.tiktok.com/@',
    dominios: ['tiktok.com'],
    icono: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.5 2.5 4.5 5 5"/>'
  }
]

/** Convierte lo que vino en la planilla en un link a la red, o undefined si no se puede. */
export function urlDeRed(red: Red, valor: string | undefined): string | undefined {
  const v = valor?.trim()
  if (!v) return undefined
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v)
      const host = u.hostname.replace(/^www\.|^m\./, '')
      if (!red.dominios.some((d) => host === d || host.endsWith(`.${d}`))) return undefined
      // Los links compartidos desde la app traen parámetros de seguimiento (igsh, utm_…, hl).
      // Facebook es la excepción: profile.php?id=… necesita el parámetro.
      if (red.clave !== 'facebook') {
        u.search = ''
        u.hash = ''
      }
      u.protocol = 'https:'
      return u.href
    } catch {
      return undefined
    }
  }
  const usuario = v.replace(/^@/, '').replace(/\/+$/, '')
  return /^[\w.-]{2,60}$/.test(usuario) ? `${red.base}${usuario}` : undefined
}
