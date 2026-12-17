import { describe, expect, it } from 'vitest'
import { SITE_URL } from '../src/config'
import { GET } from '../src/pages/robots.txt'

const texto = await (await GET({} as never)).text()

describe('robots.txt', () => {
  it.each(['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot'])('permite a %s', (bot) => {
    expect(texto).toContain(`User-agent: ${bot}\nAllow: /`)
  })

  it.each(['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot'])(
    'deja el cartel fuera para %s',
    (bot) => {
      const grupo = texto.split('\n\n').find((g) => g.startsWith(`User-agent: ${bot}\n`))
      expect(grupo).toContain('Disallow: /*/cartel')
    }
  )

  it('mantiene el cartel fuera para todos', () => {
    expect(texto).toContain('User-agent: *')
    expect(texto).toContain('Disallow: /*/cartel')
  })

  it('tiene Sitemap y apunta a llms.txt', () => {
    expect(texto).toMatch(/^Sitemap: /m)
    expect(texto).toContain(`# Para IA: ${SITE_URL}/llms.txt`)
  })
})
