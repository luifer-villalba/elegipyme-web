// Genera el favicon, los íconos y el manifiesto de Entre Pymes con la ronda de toldos (D-058).
// Se corre a mano cuando cambia la marca y se suben los archivos generados:
//   node scripts/iconos.mjs
// No corre en el build.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { svgMarca, TOLDOS } from '../src/components/marca.ts'

const PUBLICO = join(import.meta.dirname, '..', 'public')
const CLARO = { rojo: '#D52B1E', azul: '#0038A8' }
const OSCURO = { rojo: '#F0473A', azul: '#5B8DEF' }

// Favicon: en la pestaña oscura del navegador pasa a los colores de oscuro.
const caminos = TOLDOS.map((d, i) => `<path d="${d}" class="${i % 2 === 0 ? 'r' : 'a'}"/>`).join('')
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>.r{fill:${CLARO.rojo}}.a{fill:${CLARO.azul}}@media (prefers-color-scheme:dark){.r{fill:${OSCURO.rojo}}.a{fill:${OSCURO.azul}}}</style>${caminos}</svg>\n`
writeFileSync(join(PUBLICO, 'favicon.svg'), favicon)

// PNG: la marca en claro sobre blanco, con 12 % de margen.
function png(lado) {
  const margen = Math.round(lado * 0.12)
  const interior = lado - margen * 2
  const marca = svgMarca(CLARO).replace(
    '<svg ',
    `<svg x="${margen}" y="${margen}" width="${interior}" height="${interior}" `
  )
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}"><rect width="${lado}" height="${lado}" fill="#FFFFFF"/>${marca}</svg>`
  return new Resvg(svg, { fitTo: { mode: 'width', value: lado } }).render().asPng()
}
writeFileSync(join(PUBLICO, 'apple-touch-icon.png'), png(180))
writeFileSync(join(PUBLICO, 'icono-512.png'), png(512))

const manifiesto = {
  name: 'Entre Pymes',
  short_name: 'Entre Pymes',
  icons: [{ src: '/icono-512.png', sizes: '512x512', type: 'image/png' }],
  theme_color: '#FFFFFF',
  background_color: '#FFFFFF',
  display: 'browser'
}
writeFileSync(join(PUBLICO, 'site.webmanifest'), `${JSON.stringify(manifiesto)}\n`)
console.log('Listo: favicon.svg, apple-touch-icon.png, icono-512.png y site.webmanifest en public/.')
