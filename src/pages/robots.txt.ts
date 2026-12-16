import type { APIRoute } from 'astro'
import { SITE_URL } from '../config'

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /*/cartel\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
