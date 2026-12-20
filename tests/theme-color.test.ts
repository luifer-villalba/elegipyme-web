import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COLOR_FONDO_CLARO, COLOR_LOGO_AZUL, COLOR_LOGO_ROJO } from '../src/styles/colores'

const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')
const valor = (nombre: string) =>
  tokens.match(new RegExp(`--color-${nombre}:\\s*(#[0-9A-Fa-f]{6})`))?.[1]?.toUpperCase()

describe('colores.ts acompaña a tokens.css', () => {
  it('la barra del navegador en claro es la crema del fondo, no el papel lila', () => {
    expect(tokens).toMatch(/--color-fondo-pagina:\s*var\(--color-crema\)/)
    expect(COLOR_FONDO_CLARO).toBe(valor('crema'))
  })
  it('los colores del logo son los de tokens.css', () => {
    expect(COLOR_LOGO_ROJO).toBe(valor('logo-rojo'))
    expect(COLOR_LOGO_AZUL).toBe(valor('logo-azul'))
  })
})
