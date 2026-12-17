import type { APIRoute } from 'astro'
import { SITE_URL } from '../config'

/** Rastreadores de IA nombrados a propósito: el directorio es abierto (CC BY 4.0). */
const BOTS_IA = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']

export const GET: APIRoute = () => {
  const ia = BOTS_IA.map((b) => `User-agent: ${b}\nAllow: /\n`).join('\n')
  return new Response(
    `# Para IA: ${SITE_URL}/llms.txt\n\nUser-agent: *\nAllow: /\nDisallow: /*/cartel\n\n${ia}\nSitemap: ${SITE_URL}/sitemap.xml\n`
  )
}
