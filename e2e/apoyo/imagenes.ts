import type { Page } from '@playwright/test'

/** Un PNG hecho con canvas en el navegador: así no hay archivos binarios en el repo. */
export async function png(page: Page, ancho: number, alto: number, color: string): Promise<Buffer> {
  const bytes = await page.evaluate(
    async ([w, h, c]) => {
      const lienzo = document.createElement('canvas')
      lienzo.width = w
      lienzo.height = h
      const x = lienzo.getContext('2d')
      if (!x) throw new Error('sin canvas')
      x.fillStyle = c
      x.fillRect(0, 0, w, h)
      x.fillStyle = 'rgb(20, 20, 20)'
      x.font = 'bold 120px sans-serif'
      x.fillText('LOGO', w / 2 - 150, h / 2 + 40)
      const blob = await new Promise<Blob | null>((r) => lienzo.toBlob(r, 'image/png'))
      if (!blob) throw new Error('sin blob')
      return [...new Uint8Array(await blob.arrayBuffer())]
    },
    [ancho, alto, color] as const
  )
  return Buffer.from(bytes)
}
