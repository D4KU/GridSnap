async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export async function downloadShareCard(qr: SVGSVGElement, logo: string, caption: string, address: string) {
  // Render each QR module at an integer pixel scale, including the quiet zone.
  const qrImage = qr.cloneNode(true) as SVGSVGElement
  const modules = qr.viewBox.baseVal.width
  const qrSize = modules * Math.floor(490 / modules)
  qrImage.setAttribute('width', String(qrSize))
  qrImage.setAttribute('height', String(qrSize))
  // SVG images rasterized through a data URL cannot load external resources.
  const response = await fetch(logo)
  if (!response.ok) throw new Error('Could not load the GridSnap logo')
  const logoUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await response.text())}`
  qrImage.querySelector('image')?.setAttribute('href', logoUrl)
  const qrUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(qrImage))}`
  const [code, mark] = await Promise.all([loadImage(qrUrl), loadImage(logoUrl)])

  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 820
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')

  context.fillStyle = '#e9f1e6'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(mark, 328, 38, 64, 64)
  context.textAlign = 'center'
  context.fillStyle = '#193f38'
  context.font = 'bold 44px system-ui, sans-serif'
  context.fillText('GridSnap', 360, 162)
  context.drawImage(code, Math.floor((canvas.width - qrSize) / 2), 194)
  context.font = '600 30px system-ui, sans-serif'
  context.fillText(caption, 360, 735)
  context.font = '23px system-ui, sans-serif'
  context.fillText(address, 360, 776)

  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = 'gridsnap-share.png'
  link.click()
}
