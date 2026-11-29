import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'url'
import * as path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FIXTURE_IMAGE = path.join(__dirname, 'fixtures', 'test.png')

const GRIDS = [
  { id: '1x1', rows: 1, cols: 1, label: '1×1' },
  { id: '3x3', rows: 3, cols: 3, label: '3×3' },
  { id: '2x2', rows: 2, cols: 2, label: '2×2' },
  { id: '1x2', rows: 1, cols: 2, label: '1×2' },
  { id: '1x3', rows: 1, cols: 3, label: '1×3' },
  { id: '1x4', rows: 1, cols: 4, label: '1×4' },
  { id: '2x3', rows: 2, cols: 3, label: '2×3' },
]

const RATIOS = [
  { label: '1:1',  w: 1, h: 1  },
  { label: '3:4',  w: 3, h: 4  },
  { label: '4:5',  w: 4, h: 5  },
  { label: '9:16', w: 9, h: 16 },
]

test.describe('Grid overlay alignment', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.setViewportSize({ width: 390, height: 844 })

    // Use Playwright's setInputFiles — works reliably in CI without dialog
    const fileInput = page.locator('input[type=file]')
    await fileInput.setInputFiles(FIXTURE_IMAGE)

    // Wait for react-easy-crop to render and overlay to appear
    await page.waitForSelector('[data-testid="grid-overlay"]', { timeout: 10_000 })
  })

  for (const grid of GRIDS) {
    for (const ratio of RATIOS) {
      test(`${grid.label} @ ${ratio.label} — cells have correct aspect ratio`, async ({ page }) => {
        const expectedGridAspect = (grid.cols / grid.rows) * (ratio.w / ratio.h)
        const expectedCellAspect = ratio.w / ratio.h

        await page.getByRole('button', { name: grid.label }).click()
        await page.getByText(ratio.label).first().click()
        await page.waitForTimeout(300)

        const overlay = page.locator('[data-testid="grid-overlay"]')
        const box = await overlay.boundingBox()
        expect(box, 'overlay must be visible').not.toBeNull()

        // Overall grid aspect ratio
        const actualGridAspect = box!.width / box!.height
        expect(actualGridAspect).toBeCloseTo(expectedGridAspect, 1)

        // Each cell's aspect ratio
        const cellW = box!.width / grid.cols
        const cellH = box!.height / grid.rows
        expect(cellW / cellH).toBeCloseTo(expectedCellAspect, 1)
      })
    }
  }
})

test('1×1 saves one photo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles(FIXTURE_IMAGE)
  await page.getByRole('button', { name: '1×1' }).click()
  await page.getByText('4:5').first().click()
  await expect(page.locator('[data-testid="grid-overlay"]')).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save photo' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('gridsnap-1.jpg')
  const feedback = page.getByRole('status').filter({ hasText: 'Download started' })
  await expect(feedback).toBeInViewport()
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(feedback).toBeInViewport()
  await feedback.getByRole('button', { name: 'Close' }).click()
  await expect(feedback).toHaveCount(0)
})

for (const [width, height] of [[1200, 900], [900, 1600]]) {
  test(`preserves photo proportions from preview to export for ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
    await page.goto('./')
    const photo = await page.evaluate(({ width, height }) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = '#e00000'
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, 100, 0, 2 * Math.PI)
      ctx.fill()
      return canvas.toDataURL().split(',')[1]
    }, { width, height })
    await page.locator('input[type=file]').setInputFiles({
      name: 'proportion-check.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64'),
    })
    await expect(page.getByTestId('grid-overlay')).toBeVisible()
    const image = page.locator('.reactEasyCrop_Image')
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => {
      const style = getComputedStyle(img)
      return Math.abs(parseFloat(style.width) / parseFloat(style.height) - img.naturalWidth / img.naturalHeight)
    })).toBeLessThan(0.002)

    const downloadEvent = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Save photo' }).click()
    const download = await downloadEvent
    const jpeg = await readFile((await download.path())!)
    const exported = await page.evaluate(async data => {
      const image = new Image()
      image.src = `data:image/jpeg;base64,${data}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let left = canvas.width
      let right = 0
      let top = canvas.height
      let bottom = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] < 150 || pixels[i + 1] > 60 || pixels[i + 2] > 60) continue
        const x = (i / 4) % canvas.width
        const y = Math.floor(i / 4 / canvas.width)
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
      return { width: canvas.width, height: canvas.height, circleWidth: right - left + 1, circleHeight: bottom - top + 1 }
    }, jpeg.toString('base64'))
    expect(exported.width).toBe(1080)
    expect(exported.height).toBe(1080)
    expect(exported.circleWidth).toBeGreaterThan(100)
    expect(Math.abs(exported.circleWidth - exported.circleHeight)).toBeLessThanOrEqual(2)
  })
}

test('zooms out below 1× and keeps the complete crop covered by the photo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const slider = page.getByRole('slider', { name: 'Zoom' })
  const frame = page.getByTestId('grid-overlay')
  const image = page.locator('.reactEasyCrop_Image')
  await expect.poll(async () => Number(await slider.getAttribute('min'))).toBeLessThan(0.9)
  const start = (await image.boundingBox())!
  await slider.press('Home')
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(0.9)
  const zoomedOut = (await image.boundingBox())!
  const crop = (await frame.boundingBox())!
  expect(zoomedOut.width).toBeLessThan(start.width)
  expect(zoomedOut.x).toBeLessThanOrEqual(crop.x + 1)
  expect(zoomedOut.y).toBeLessThanOrEqual(crop.y + 1)
  expect(zoomedOut.x + zoomedOut.width).toBeGreaterThanOrEqual(crop.x + crop.width - 1)
  expect(zoomedOut.y + zoomedOut.height).toBeGreaterThanOrEqual(crop.y + crop.height - 1)
  await expect(page.getByRole('button', { name: 'Save 9 tiles' })).toBeEnabled()
})
