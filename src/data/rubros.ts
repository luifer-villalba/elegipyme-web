/**
 * Rubros de Entre Pymes. Única fuente de nombres, colores, tramas e íconos.
 *
 * Para sumar un rubro: agregá una entrada, una trama en `tramas` y su ícono.
 * El `color` es vivo y lleva texto blanco encima (contraste ≥ 4,5:1); el
 * `claro` es el fondo suave del rubro y lleva texto en tinta. La paleta está
 * en docs/direccion-visual.md. Después cargalo en la columna "Rubro Elegí
 * Pyme" de la planilla.
 *
 * Los colores viven acá y no en tokens.css porque las portadas se generan
 * con Satori, que no lee CSS.
 */

export { COLOR_BLANCO as BLANCO } from '../styles/colores'

export interface Rubro {
  slug: string
  nombre: string
  /** Nombre corto para la etiqueta de la portada y los chips. */
  corto: string
  color: string
  /** Fondo claro del rubro, con texto en tinta encima. */
  claro: string
  trama: keyof typeof tramas
  /** Paths de un ícono de 24×24, solo trazo. */
  icono: string
  /** Valores de la columna Rubro del sitio de Asomipymes que caen acá por defecto. */
  alias: string[]
}

/** Si un rubro no se reconoce, el socio cae en "otros" y el build lo avisa. */
export const RUBRO_POR_DEFECTO = 'otros'

export const RUBROS: Rubro[] = [
  {
    slug: 'alimentos',
    nombre: 'Alimentos y bebidas',
    corto: 'Alimentos',
    color: '#C2410C',
    claro: '#FFEDD5',
    trama: 'citricos',
    icono: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7"/>',
    alias: ['Alimentos y Bebidas']
  },
  {
    slug: 'gastronomia',
    nombre: 'Gastronomía y eventos',
    corto: 'Gastronomía',
    color: '#C92A2A',
    claro: '#FFE3E3',
    trama: 'manteles',
    icono: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 0-3 2-3 6s1 4 3 4v8"/>',
    alias: []
  },
  {
    slug: 'ropa',
    nombre: 'Ropa y calzado',
    corto: 'Ropa',
    color: '#C2255C',
    claro: '#FFDEEB',
    trama: 'zigzag',
    icono: '<path d="M9 3 4 6l2 5 2-1v11h8V10l2 1 2-5-5-3c0 2-1.5 3-3 3S9 5 9 3z"/>',
    alias: ['Textil / Confecciones']
  },
  {
    slug: 'joyas',
    nombre: 'Joyas, regalos y artesanía',
    corto: 'Joyas y regalos',
    color: '#9C36B5',
    claro: '#F8E1FF',
    trama: 'rombos',
    icono: '<path d="M6 4h12l3 5-9 11L3 9l3-5zM3 9h18M9 4l3 16 3-16"/>',
    alias: []
  },
  {
    slug: 'belleza',
    nombre: 'Belleza y estética',
    corto: 'Belleza',
    color: '#D6336C',
    claro: '#FFE0EC',
    trama: 'ondas',
    icono: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16 18 3M16 16 6 3"/>',
    alias: []
  },
  {
    slug: 'salud',
    nombre: 'Salud y mascotas',
    corto: 'Salud',
    color: '#0B7285',
    claro: '#D3F9F4',
    trama: 'cruces',
    icono: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    alias: ['Salud / Farmacia']
  },
  {
    slug: 'construccion',
    nombre: 'Construcción y ferretería',
    corto: 'Construcción',
    color: '#B35C00',
    claro: '#FFF0C2',
    trama: 'ladrillos',
    icono: '<rect x="3" y="5" width="18" height="14"/><path d="M3 12h18M9 5v7M15 12v7"/>',
    alias: ['Construcción']
  },
  {
    slug: 'madera',
    nombre: 'Madera y muebles',
    corto: 'Madera y muebles',
    color: '#A0522D',
    claro: '#FBE6D4',
    trama: 'vetas',
    icono: '<path d="M4 11h16v5H4zM6 16v4M18 16v4M6 11V5h12v6"/>',
    alias: ['Madera / Muebles']
  },
  {
    slug: 'automotor',
    nombre: 'Automotor',
    corto: 'Automotor',
    color: '#1864AB',
    claro: '#DBEDFF',
    trama: 'llantas',
    icono: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    alias: []
  },
  {
    slug: 'industria',
    nombre: 'Industria y metalúrgica',
    corto: 'Industria',
    color: '#495057',
    claro: '#E9ECEF',
    trama: 'engranajes',
    icono:
      '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/><circle cx="12" cy="12" r="7"/>',
    alias: ['Manufactura / Industria', 'Metalmecánica']
  },
  {
    slug: 'tecnologia',
    nombre: 'Tecnología',
    corto: 'Tecnología',
    color: '#3B5BDB',
    claro: '#E0E7FF',
    trama: 'circuitos',
    icono: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
    alias: ['Tecnología / TIC']
  },
  {
    slug: 'imprenta',
    nombre: 'Imprenta, publicidad y diseño',
    corto: 'Imprenta y diseño',
    color: '#C2185B',
    claro: '#FCE4EF',
    trama: 'medioTono',
    icono: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3"/><rect x="7" y="14" width="10" height="7"/>',
    alias: ['Publicidad / Arte / Diseño']
  },
  {
    slug: 'legal',
    nombre: 'Legal y contable',
    corto: 'Legal y contable',
    color: '#364FC7',
    claro: '#E3E8FF',
    trama: 'renglones',
    icono: '<path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7h6zM17 7l-3 7h6z"/>',
    alias: []
  },
  {
    slug: 'consultoria',
    nombre: 'Consultoría y servicios a empresas',
    corto: 'Consultoría',
    color: '#6741D9',
    claro: '#EAE2FF',
    trama: 'planilla',
    icono: '<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M9 7V4h6v3M3 13h18"/>',
    alias: ['Consultoría / Asesoría', 'Financiero / Seguros']
  },
  {
    slug: 'limpieza',
    nombre: 'Limpieza y fumigación',
    corto: 'Limpieza',
    color: '#0C7C9E',
    claro: '#D5F3FB',
    trama: 'burbujas',
    icono: '<path d="M9 3h6v4H9zM8 7h8l1 14H7z"/><path d="M15 3h3"/>',
    alias: []
  },
  {
    slug: 'agro',
    nombre: 'Agro y jardín',
    corto: 'Agro y jardín',
    color: '#237A35',
    claro: '#DDF7D8',
    trama: 'hojas',
    icono: '<path d="M12 21V11M12 11C12 6 8 3 4 3c0 5 3 8 8 8zM12 14c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
    alias: ['Agricultura / Agro']
  },
  {
    slug: 'comercio',
    nombre: 'Comercio y distribuidoras',
    corto: 'Comercio',
    color: '#9A5B00',
    claro: '#FFF1CC',
    trama: 'cajas',
    icono: '<path d="M3 9 5 4h14l2 5M3 9h18v11H3zM9 20v-6h6v6"/>',
    alias: ['Comercio / Retail']
  },
  {
    slug: 'otros',
    nombre: 'Otros servicios',
    corto: 'Otros servicios',
    color: '#5F3DC4',
    claro: '#ECE6FF',
    trama: 'puntos',
    icono: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    alias: ['Servicios Profesionales', 'Otro']
  }
]

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Busca un rubro por slug, nombre, nombre corto o alias del sitio. */
export function rubroDe(valor: string | undefined): Rubro | undefined {
  const v = quitarTildes(valor ?? '')
  if (!v) return undefined
  return RUBROS.find(
    (r) =>
      r.slug === v ||
      quitarTildes(r.nombre) === v ||
      quitarTildes(r.corto) === v ||
      r.alias.some((a) => quitarTildes(a) === v)
  )
}

export function rubroPorSlug(slug: string): Rubro {
  const r = RUBROS.find((x) => x.slug === slug)
  if (!r) throw new Error(`Rubro inexistente: ${slug}`)
  return r
}

/**
 * CSS con el color de cada rubro: `.rubro-<slug>` define `--rubro` y
 * `--rubro-claro`. Base.astro lo emite una vez en el <head>, así la tarjeta
 * del navegador solo necesita el slug del rubro.
 */
export function cssRubros(): string {
  return RUBROS.map((r) => `.rubro-${r.slug}{--rubro:${r.color};--rubro-claro:${r.claro}}`).join('\n')
}

/*
 * Tramas: el contenido de una baldosa de 120×120, en blanco. La opacidad
 * (22 %) la pone quien la dibuja. Solo trazos y formas simples: nada de
 * degradés.
 */
const T = 'fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
const F = 'fill="#FFFFFF"'

export const tramas = {
  citricos: `<g ${T}><circle cx="30" cy="30" r="22"/><circle cx="30" cy="30" r="16"/><path d="M30 14v32M14 30h32M18.7 18.7l22.6 22.6M41.3 18.7 18.7 41.3"/><circle cx="90" cy="90" r="22"/><circle cx="90" cy="90" r="16"/><path d="M90 74v32M74 90h32M78.7 78.7l22.6 22.6M101.3 78.7l-22.6 22.6"/></g>`,
  manteles: `<g ${F}><rect x="0" y="0" width="30" height="30" opacity="0.6"/><rect x="60" y="0" width="30" height="30" opacity="0.6"/><rect x="30" y="30" width="30" height="30" opacity="0.6"/><rect x="90" y="30" width="30" height="30" opacity="0.6"/><rect x="0" y="60" width="30" height="30" opacity="0.6"/><rect x="60" y="60" width="30" height="30" opacity="0.6"/><rect x="30" y="90" width="30" height="30" opacity="0.6"/><rect x="90" y="90" width="30" height="30" opacity="0.6"/></g>`,
  zigzag: `<g ${T} stroke-dasharray="7 6"><path d="M0 20l15 15 15-15 15 15 15-15 15 15 15-15 15 15 15-15"/><path d="M0 80l15 15 15-15 15 15 15-15 15 15 15-15 15 15 15-15"/></g>`,
  rombos: `<g ${T}><path d="M30 6l22 24-22 24L8 30z"/><path d="M8 30h44M30 6l-8 24 8 24 8-24z"/><path d="M90 66l22 24-22 24-22-24z"/><path d="M68 90h44M90 66l-8 24 8 24 8-24z"/></g>`,
  ondas: `<g ${T}><path d="M0 20c15-12 30 12 45 0s30-12 45 0 30 12 30 0"/><path d="M0 60c15-12 30 12 45 0s30-12 45 0 30 12 30 0"/><path d="M0 100c15-12 30 12 45 0s30-12 45 0 30 12 30 0"/></g>`,
  cruces: `<g ${T}><path d="M30 20v20M20 30h20M90 80v20M80 90h20M90 20v8M86 24h8M30 86v8M26 90h8"/></g>`,
  ladrillos: `<g ${T}><path d="M0 2h120M0 32h120M0 62h120M0 92h120M30 2v30M90 2v30M60 32v30M0 32v30M120 32v30M30 62v30M90 62v30M60 92v30"/></g>`,
  vetas: `<g ${T}><path d="M0 15c30-8 50 8 80 0s30-6 40-2"/><path d="M0 45c25 6 55-10 80-2s30 6 40 0"/><path d="M0 75c30-8 50 8 80 0s30-6 40-2"/><path d="M0 105c25 6 55-10 80-2s30 6 40 0"/><ellipse cx="60" cy="60" rx="10" ry="5"/></g>`,
  llantas: `<g ${T}><circle cx="35" cy="35" r="24"/><circle cx="35" cy="35" r="8"/><path d="M35 11v16M35 43v16M11 35h16M43 35h16"/><path d="M60 120 120 60M80 120l40-40M100 120l20-20"/></g>`,
  engranajes: `<g ${T}><circle cx="40" cy="40" r="16"/><circle cx="40" cy="40" r="6"/><path d="M40 16v-6M40 64v6M16 40h-6M64 40h6M23 23l-4-4M57 57l4 4M23 57l-4 4M57 23l4-4"/><circle cx="92" cy="92" r="10"/><path d="M92 76v-5M92 108v5M76 92h-5M108 92h5"/></g>`,
  circuitos: `<g ${T}><path d="M10 20h40v30h40M30 100V70h50v-20M100 10v30h10"/></g><g ${F}><circle cx="10" cy="20" r="5"/><circle cx="90" cy="50" r="5"/><circle cx="30" cy="100" r="5"/><circle cx="100" cy="10" r="5"/><circle cx="110" cy="40" r="5"/><circle cx="70" cy="90" r="3"/><circle cx="105" cy="105" r="3"/></g>`,
  medioTono: `<g ${F}><circle cx="15" cy="15" r="7"/><circle cx="45" cy="15" r="5"/><circle cx="75" cy="15" r="3.5"/><circle cx="105" cy="15" r="2"/><circle cx="15" cy="45" r="5"/><circle cx="45" cy="45" r="3.5"/><circle cx="75" cy="45" r="2"/><circle cx="15" cy="75" r="3.5"/><circle cx="45" cy="75" r="2"/><circle cx="15" cy="105" r="2"/></g>`,
  renglones: `<g ${T}><path d="M0 20h120M0 50h120M0 80h120M0 110h120M18 0v120"/></g>`,
  planilla: `<g ${T}><path d="M0 0h120v120H0zM40 0v120M80 0v120M0 30h120M0 60h120M0 90h120"/></g>`,
  burbujas: `<g ${T}><circle cx="25" cy="30" r="16"/><circle cx="60" cy="20" r="7"/><circle cx="90" cy="70" r="20"/><circle cx="40" cy="90" r="10"/><circle cx="105" cy="20" r="4"/></g>`,
  hojas: `<g ${T}><path d="M30 50C30 30 45 18 60 15c0 20-12 33-30 35zM30 50 50 25"/><path d="M90 110c0-20 15-32 30-35 0 20-12 33-30 35zM90 110l20-25"/><path d="M0 75h60M60 75c10 0 15-5 20-5"/></g>`,
  cajas: `<g ${T}><rect x="10" y="60" width="45" height="45"/><rect x="60" y="60" width="45" height="45"/><rect x="35" y="15" width="45" height="45"/><path d="M27 60v12M77 60v12M52 15v12"/></g>`,
  puntos: `<g ${F}><circle cx="20" cy="20" r="4"/><circle cx="60" cy="20" r="4"/><circle cx="100" cy="20" r="4"/><circle cx="40" cy="60" r="4"/><circle cx="80" cy="60" r="4"/><circle cx="20" cy="100" r="4"/><circle cx="60" cy="100" r="4"/><circle cx="100" cy="100" r="4"/></g>`
} as const
