import type { APIRoute } from 'astro'
import { SITE_URL } from '../config'

/** Rastreadores de IA nombrados a propósito: el directorio es abierto (CC BY 4.0). */
const BOTS_IA = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']

// El panel no tiene nada que rastrear (y Access lo cierra igual).
const CARTEL = 'Disallow: /*/cartel\nDisallow: /admin'

export const GET: APIRoute = () => {
  const ia = BOTS_IA.map((b) => `User-agent: ${b}\nAllow: /\n${CARTEL}\n`).join('\n')
  return new Response(
    `# Para IA: ${SITE_URL}/llms.txt\n\nUser-agent: *\nAllow: /\n${CARTEL}\n\n${ia}\nSitemap: ${SITE_URL}/sitemap.xml\n`
  )
}
