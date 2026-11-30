import { t } from '../i18n'

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

function lines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const tokens = /[\u3400-\u9fff]/u.test(text)
    ? text.match(/[A-Za-z0-9]+(?:[ -][A-Za-z0-9]+)*|./gu) ?? []
    : text.split(/(?<=\s)/)
  const result: string[] = []
  let line = ''
  for (const token of tokens) {
    if (line && ctx.measureText(line + token).width > width) {
      result.push(line.trimEnd())
      line = token.trimStart()
    } else {
      line += token
    }
  }
  if (line) result.push(line.trimEnd())
  return result
}

export async function renderShareCard(qr: SVGSVGElement, logo: string): Promise<File> {
  const qrImage = qr.cloneNode(true) as SVGSVGElement
  const modules = qr.viewBox.baseVal.width
  // Keep each module square and aligned to a whole pixel, including the quiet zone.
  const qrSize = modules * Math.floor(420 / modules)
  qrImage.setAttribute('width', String(qrSize))
  qrImage.setAttribute('height', String(qrSize))
  const response = await fetch(logo)
  if (!response.ok) throw new Error('Could not load the GridSnap logo')
  const dataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const logoUrl = dataUrl(await response.text())
  // Rasterizing an SVG as an image requires its logo to be self-contained.
  qrImage.querySelector('image')?.setAttribute('href', logoUrl)
  const [code, mark] = await Promise.all([
    loadImage(dataUrl(new XMLSerializer().serializeToString(qrImage))),
    loadImage(logoUrl),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = 720
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')

  const bodyFont = '26px system-ui, sans-serif'
  const lineHeight = 37
  const contentWidth = 592
  ctx.font = bodyFont
  const scanLines = lines(ctx, t.scanHelp, contentWidth)
  const steps = t.installSteps.map(step => ({ ...step, body: lines(ctx, step.text, contentWidth) }))
  const scanY = 136 + qrSize + 23
  const installY = scanY + 52 + scanLines.length * lineHeight + 32
  canvas.height = installY + 79 + steps.reduce((height, step) => height + 70 + step.body.length * lineHeight, 0)

  ctx.fillStyle = '#e9f1e6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.roundRect(40, installY - 22, 640, canvas.height - installY - 14, 24)
  ctx.fill()

  ctx.textBaseline = 'top'
  ctx.fillStyle = '#193f38'
  ctx.drawImage(mark, 64, 48, 58, 58)
  ctx.font = 'bold 49px system-ui, sans-serif'
  ctx.fillText('GridSnap', 140, 49)
  ctx.drawImage(code, Math.floor((canvas.width - qrSize) / 2), 136)
  ctx.textAlign = 'center'
  ctx.font = 'bold 35px system-ui, sans-serif'
  ctx.fillText(t.scan, 360, scanY)
  ctx.font = bodyFont
  ctx.fillStyle = '#42574e'
  scanLines.forEach((line, i) => ctx.fillText(line, 360, scanY + 52 + i * lineHeight))

  ctx.textAlign = 'start'
  ctx.fillStyle = '#193f38'
  ctx.font = 'bold 36px system-ui, sans-serif'
  ctx.fillText(t.installTitle, 64, installY)
  let y = installY + 60
  for (const step of steps) {
    ctx.fillStyle = '#193f38'
    ctx.font = 'bold 27px system-ui, sans-serif'
    ctx.fillText(step.platform, 64, y)
    ctx.fillStyle = '#42574e'
    ctx.font = bodyFont
    step.body.forEach((line, i) => ctx.fillText(line, 64, y + 40 + i * lineHeight))
    y += 70 + step.body.length * lineHeight
  }

  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png')
  })
  return new File([png], 'gridsnap-share.png', { type: 'image/png' })
}
