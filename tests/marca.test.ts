import { expect, it } from 'vitest'
import { svgMarca, TOLDOS } from '../src/components/marca'

it('la ronda tiene 4 toldos', () => expect(TOLDOS).toHaveLength(4))
it('alterna rojo y azul', () => {
  const svg = svgMarca({ rojo: '#D52B1E', azul: '#0038A8' })
  expect(svg.match(/fill="(#[0-9A-F]+)"/g)).toEqual([
    'fill="#D52B1E"',
    'fill="#0038A8"',
    'fill="#D52B1E"',
    'fill="#0038A8"'
  ])
  expect(svg).toContain('viewBox="0 0 100 100"')
})
