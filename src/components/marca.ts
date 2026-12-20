/**
 * La marca de Entre Pymes: una ronda de 4 toldos (D-058). Un solo lugar con los
 * trazos: los usan Logo.astro y scripts/iconos.mjs (favicon e íconos).
 * viewBox 0 0 100 100; los colores van alternados rojo, azul, rojo, azul.
 */
export const TOLDOS: readonly string[] = [
  'M54.1 3.18A47 47 0 0 1 96.82 45.9L77.89 47.56A6.46 6.46 0 0 1 73.83 35.3A6.46 6.46 0 0 1 64.7 26.17A6.46 6.46 0 0 1 52.44 22.11Z',
  'M96.82 54.1A47 47 0 0 1 54.1 96.82L52.44 77.89A6.46 6.46 0 0 1 64.7 73.83A6.46 6.46 0 0 1 73.83 64.7A6.46 6.46 0 0 1 77.89 52.44Z',
  'M45.9 96.82A47 47 0 0 1 3.18 54.1L22.11 52.44A6.46 6.46 0 0 1 26.17 64.7A6.46 6.46 0 0 1 35.3 73.83A6.46 6.46 0 0 1 47.56 77.89Z',
  'M3.18 45.9A47 47 0 0 1 45.9 3.18L47.56 22.11A6.46 6.46 0 0 1 35.3 26.17A6.46 6.46 0 0 1 26.17 35.3A6.46 6.46 0 0 1 22.11 47.56Z'
]

/** El SVG de la ronda con colores fijos (favicon, íconos, portadas). */
export function svgMarca({ rojo, azul }: { rojo: string; azul: string }): string {
  const caminos = TOLDOS.map((d, i) => `<path d="${d}" fill="${i % 2 === 0 ? rojo : azul}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${caminos}</svg>`
}
