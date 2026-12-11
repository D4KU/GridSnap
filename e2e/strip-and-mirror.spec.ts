import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Load a photo that is red on the left half and blue on the right half. */
async function addTwoTonePhoto(page: Page, width: number, height: number) {
  const photo = await page.evaluate(({ width, height }) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#e00000'
    ctx.fillRect(0, 0, width / 2, height)
    ctx.fillStyle = '#0000e0'
    ctx.fillRect(width / 2, 0, width / 2, height)
    return canvas.toDataURL().split(',')[1]
  }, { width, height })
  await page.locator('input[type=file]').setInputFiles({
    name: 'two-tone.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo, 'base64'),
  })
}

/** Sample a saved JPEG at the far left, centre, and far right. */
async function readTileColors(page: Page, bytes: Buffer) {
  return page.evaluate(async data => {
    const image = new Image()
    image.src = `data:image/jpeg;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const sample = (fraction: number) => {
      const [r, g, b] = ctx.getImageData(Math.round(canvas.width * fraction), Math.round(canvas.height / 2), 1, 1).data
      return { r, g, b }
    }
    return { width: canvas.width, height: canvas.height, left: sample(0.05), center: sample(0.5), right: sample(0.95) }
  }, bytes.toString('base64'))
}

async function saveAndReadTiles(page: Page) {
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: /Save / }).click()
  const path = await (await downloadPromise).path()
  const archive = unzipSync(new Uint8Array(await readFile(path!)))
  return Object.entries(archive)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, data]) => Buffer.from(data))
}

/** Switch split mode and wait for the composed strip image to be reloaded. */
async function setSplitMode(page: Page, name: string) {
  const media = page.locator('.reactEasyCrop_Image')
  const before = await media.getAttribute('src')
  await page.getByRole('button', { name, exact: true }).click()
  await expect.poll(() => media.getAttribute('src')).not.toBe(before)
  await expect.poll(() => media.evaluate(el => {
    const image = el as HTMLImageElement
    return image.complete && image.naturalWidth > 0
  })).toBe(true)
}

/** Sample the left and right edges of what the crop preview currently shows. */
async function readPreviewColors(page: Page) {
  const clip = (await page.getByTestId('grid-overlay').boundingBox())!
  const shot = await page.screenshot({ clip })
  return page.evaluate(async (data: string) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const sample = (fraction: number) => {
      const [r, g, b] = ctx.getImageData(Math.round(canvas.width * fraction), Math.round(canvas.height / 2), 1, 1).data
      return { r, g, b }
    }
    return { left: sample(0.05), right: sample(0.95) }
  }, shot.toString('base64'))
}

test('automatic 1×n strip splits the photo into as many tiles as fit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await addTwoTonePhoto(page, 1200, 900)
  await expect(page.getByTestId('grid-overlay')).toBeVisible()

  await page.getByRole('button', { name: '1×n', exact: true }).click()
  await page.getByText('1:1', { exact: true }).first().click()

  // 1200×900 with square tiles → two whole tiles of 900px.
  const cells = page.getByTestId('grid-overlay').locator('> div')
  await expect(cells).toHaveCount(2)
  const widths = await cells.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width))
  expect(widths[1] / widths[0]).toBeCloseTo(1, 1)
  await expect(page.getByRole('group', { name: 'Split mode' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save 2 tiles' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Stretch', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Fit', exact: true })).toHaveCount(0)

  // The photo realigns inside the strip, so every cell stays the same width.
  await setSplitMode(page, 'Left')
  const leftWidths = await cells.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width))
  expect(leftWidths[0] / leftWidths[1]).toBeCloseTo(1, 1)

  // Squeeze narrows the photo into the whole tiles that fit below it.
  await setSplitMode(page, 'Squeeze')
  await expect(cells).toHaveCount(1)

  // Clip drops one tile and the leftover band.
  await page.getByRole('button', { name: 'Clip' }).click()
  await expect(cells).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Save photo' })).toBeEnabled()

  // The split controls disappear for fixed grids.
  await page.getByRole('button', { name: '3×3', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Split mode' })).toHaveCount(0)
})

test('strip split modes fill the strip or place the leftover band', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.goto('./')
  await addTwoTonePhoto(page, 2100, 900)
  await expect(page.getByTestId('grid-overlay')).toBeVisible()
  await page.getByRole('button', { name: '1×n', exact: true }).click()
  await page.getByText('1:1', { exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'Save 3 tiles' })).toBeEnabled()

  const overlay = page.getByTestId('grid-overlay')
  const cells = overlay.locator('> div')
  const widths = () => cells.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width))
  const isBlack = (c: { r: number; g: number; b: number }) => Math.max(c.r, c.g, c.b) < 45
  const isRed = (c: { r: number; g: number; b: number }) => c.r > 150 && c.b < 80
  const isBlue = (c: { r: number; g: number; b: number }) => c.b > 150 && c.r < 80
  const equalCells = async () => {
    await expect(cells).toHaveCount(3)
    const cellWidths = await widths()
    expect(cellWidths[1] / cellWidths[0]).toBeCloseTo(1, 2)
    expect(cellWidths[2] / cellWidths[0]).toBeCloseTo(1, 2)
  }

  // Stretch: the photo is widened into three equal tiles, so there is no band.
  await equalCells()
  let preview = await readPreviewColors(page)
  expect(isRed(preview.left)).toBe(true)
  expect(isBlue(preview.right)).toBe(true)
  const stretched = await saveAndReadTiles(page)
  expect(stretched).toHaveLength(3)
  const stretchedFirst = await readTileColors(page, stretched[0])
  expect(isRed(stretchedFirst.left)).toBe(true)
  expect(isRed(stretchedFirst.right)).toBe(true)

  // Squeeze: the photo is narrowed into the two whole tiles below it, so the
  // preview has no band either and the export uses fewer tiles.
  await setSplitMode(page, 'Squeeze')
  await expect(cells).toHaveCount(2)
  const squeezedWidths = await widths()
  expect(squeezedWidths[1] / squeezedWidths[0]).toBeCloseTo(1, 2)
  await expect(page.getByRole('button', { name: 'Save 2 tiles' })).toBeEnabled()
  preview = await readPreviewColors(page)
  expect(isRed(preview.left)).toBe(true)
  expect(isBlue(preview.right)).toBe(true)
  const squeezed = await saveAndReadTiles(page)
  expect(squeezed).toHaveLength(2)
  const squeezedFirst = await readTileColors(page, squeezed[0])
  expect(isRed(squeezedFirst.left)).toBe(true)
  expect(isRed(squeezedFirst.right)).toBe(true)
  const squeezedLast = await readTileColors(page, squeezed[1])
  expect(isBlue(squeezedLast.left)).toBe(true)
  expect(isBlue(squeezedLast.right)).toBe(true)

  // Left: names where the photo is aligned, so the band sits at the right
  // edge and the cells stay equal — the preview itself shows the black band.
  await setSplitMode(page, 'Left')
  await equalCells()
  preview = await readPreviewColors(page)
  expect(isRed(preview.left)).toBe(true)
  expect(isBlack(preview.right)).toBe(true)
  const leftTiles = await saveAndReadTiles(page)
  const leftFirst = await readTileColors(page, leftTiles[0])
  expect(isRed(leftFirst.left)).toBe(true)
  expect(isRed(leftFirst.right)).toBe(true)
  const leftLast = await readTileColors(page, leftTiles[2])
  expect(isBlue(leftLast.left)).toBe(true)
  expect(isBlack(leftLast.center)).toBe(true)
  expect(isBlack(leftLast.right)).toBe(true)

  // Right: the photo hugs the right edge, so the band (and the first tile)
  // starts in black.
  await setSplitMode(page, 'Right')
  await equalCells()
  preview = await readPreviewColors(page)
  expect(isBlack(preview.left)).toBe(true)
  expect(isBlue(preview.right)).toBe(true)
  const rightTiles = await saveAndReadTiles(page)
  const rightFirst = await readTileColors(page, rightTiles[0])
  expect(isBlack(rightFirst.left)).toBe(true)
  expect(isBlack(rightFirst.center)).toBe(true)
  expect(isRed(rightFirst.right)).toBe(true)
  const rightLast = await readTileColors(page, rightTiles[2])
  expect(isBlue(rightLast.left)).toBe(true)
  expect(isBlue(rightLast.right)).toBe(true)

  // Center: the band is halved, so the preview is black at both ends.
  await setSplitMode(page, 'Center')
  await equalCells()
  preview = await readPreviewColors(page)
  expect(isBlack(preview.left)).toBe(true)
  expect(isBlack(preview.right)).toBe(true)
  const centeredTiles = await saveAndReadTiles(page)
  const centeredFirst = await readTileColors(page, centeredTiles[0])
  expect(isBlack(centeredFirst.left)).toBe(true)
  expect(isRed(centeredFirst.center)).toBe(true)
  expect(isRed(centeredFirst.right)).toBe(true)
  const centeredLast = await readTileColors(page, centeredTiles[2])
  expect(isBlue(centeredLast.left)).toBe(true)
  expect(isBlue(centeredLast.center)).toBe(true)
  expect(isBlack(centeredLast.right)).toBe(true)
})

test('mirror buttons flip the preview and the exported tiles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.goto('./')
  await addTwoTonePhoto(page, 900, 900)
  await expect(page.getByTestId('grid-overlay')).toBeVisible()

  const mirror = page.getByRole('button', { name: 'Mirror horizontally' })
  const media = page.locator('.reactEasyCrop_Image')
  const mediaStyle = () => media.evaluate(el => el.getAttribute('style') ?? '')
  const isRed = (c: { r: number; g: number; b: number }) => c.r > 150 && c.b < 80
  const isBlue = (c: { r: number; g: number; b: number }) => c.b > 150 && c.r < 80

  const preview = await readPreviewColors(page)
  expect(isRed(preview.left)).toBe(true)
  expect(isBlue(preview.right)).toBe(true)

  const firstDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save photo' }).click()
  const original = await readTileColors(page, await readFile((await (await firstDownload).path())!))
  expect(original.width).toBe(1080)
  expect(isRed(original.left)).toBe(true)
  expect(isBlue(original.right)).toBe(true)

  await mirror.click()
  await expect(mirror).toHaveAttribute('aria-pressed', 'true')
  expect(await mediaStyle()).toContain('scaleX(-1)')

  // The preview mirrors in place: the colours swap sides without reframing.
  const flippedPreview = await readPreviewColors(page)
  expect(isBlue(flippedPreview.left)).toBe(true)
  expect(isRed(flippedPreview.right)).toBe(true)

  const secondDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save photo' }).click()
  const mirrored = await readTileColors(page, await readFile((await (await secondDownload).path())!))
  expect(isBlue(mirrored.left)).toBe(true)
  expect(isRed(mirrored.right)).toBe(true)

  // Both axes can be flipped independently.
  const mirrorY = page.getByRole('button', { name: 'Mirror vertically' })
  await mirrorY.click()
  await expect(mirrorY).toHaveAttribute('aria-pressed', 'true')
  expect(await mediaStyle()).toContain('scaleY(-1)')
  await mirror.click()
  await expect(mirror).toHaveAttribute('aria-pressed', 'false')
  expect(await mediaStyle()).not.toContain('scaleX(-1)')
})

test('mirroring the strip flips the composed preview and export', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.goto('./')
  await addTwoTonePhoto(page, 1200, 900)
  await page.getByRole('button', { name: '1×n', exact: true }).click()
  await page.getByText('1:1', { exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'Save 2 tiles' })).toBeEnabled()

  const isRed = (c: { r: number; g: number; b: number }) => c.r > 150 && c.b < 80
  const isBlue = (c: { r: number; g: number; b: number }) => c.b > 150 && c.r < 80
  let preview = await readPreviewColors(page)
  expect(isRed(preview.left)).toBe(true)
  expect(isBlue(preview.right)).toBe(true)

  const media = page.locator('.reactEasyCrop_Image')
  const before = await media.getAttribute('src')
  await page.getByRole('button', { name: 'Mirror horizontally' }).click()
  await expect(page.getByRole('button', { name: 'Mirror horizontally' })).toHaveAttribute('aria-pressed', 'true')
  // The strip is recomposed mirrored, so the preview swaps sides.
  await expect.poll(() => media.getAttribute('src')).not.toBe(before)
  await expect.poll(() => media.evaluate(el => {
    const image = el as HTMLImageElement
    return image.complete && image.naturalWidth > 0
  })).toBe(true)
  preview = await readPreviewColors(page)
  expect(isBlue(preview.left)).toBe(true)
  expect(isRed(preview.right)).toBe(true)

  const tiles = await saveAndReadTiles(page)
  expect(tiles).toHaveLength(2)
  const first = await readTileColors(page, tiles[0])
  expect(isBlue(first.left)).toBe(true)
  expect(isBlue(first.center)).toBe(true)
  expect(isBlue(first.right)).toBe(true)
})

test('mirrored photos follow the pointer when dragged', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await addTwoTonePhoto(page, 900, 900)
  const overlay = page.getByTestId('grid-overlay')
  await expect(overlay).toBeVisible()
  await page.getByRole('slider', { name: 'Zoom' }).fill('1.5')

  const image = page.locator('.reactEasyCrop_Image')
  // The pan offset lives in the first `translate(...)` of the media transform.
  const panX = async () => {
    const style = await image.evaluate(el => el.getAttribute('style') ?? '')
    return Number(style.match(/translate\((-?[\d.]+)px/)?.[1] ?? NaN)
  }
  const frame = (await overlay.boundingBox())!
  const center = { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 }
  const drag = async () => {
    await page.mouse.move(center.x, center.y)
    await page.mouse.down()
    await page.mouse.move(center.x + 50, center.y, { steps: 10 })
    await page.mouse.up()
  }

  await drag()
  const afterDrag = await panX()
  expect(afterDrag).toBeGreaterThan(20)

  // Mirroring keeps the framing in place instead of jumping to the other side.
  await page.getByRole('button', { name: 'Mirror horizontally' }).click()
  expect(await panX()).toBeCloseTo(afterDrag, 1)

  // Dragging a mirrored photo still moves it in the pointer's direction.
  await drag()
  expect(await panX()).toBeGreaterThan(afterDrag + 20)
})
