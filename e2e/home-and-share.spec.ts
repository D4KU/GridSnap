import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { expect, test } from '@playwright/test'

test('opens the sample and exposes the grid and zoom controls on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  await expect(page.getByRole('heading', { name: 'Crop & split' })).toBeVisible()
  await expect(page.getByRole('button', { name: '3×3', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Save 9 tiles' })).toBeEnabled()
  await page.getByRole('slider', { name: 'Zoom' }).fill('1.5')
  await expect(page.getByText('1.5×')).toBeVisible()
  await page.getByRole('button', { name: '3×3', exact: true }).click()
  await expect(page.getByRole('slider', { name: 'Zoom' })).toHaveValue('1.5')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('recovers from an unreadable photo without losing the editor', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const fileInput = page.locator('input[type=file]')
  await fileInput.setInputFiles({
    name: 'broken.png',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid image'),
  })
  await expect(page.getByRole('alert')).toContainText('Could not open this photo')
  await expect(page.getByTestId('grid-overlay')).toBeVisible()
  await fileInput.setInputFiles('e2e/fixtures/test.png')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Save 9 tiles' })).toBeEnabled()
})

test('downloads the branded share card and restores focus when the dialog closes', async ({ page }) => {
  await page.goto('./')
  const shareButton = page.getByRole('button', { name: 'Share', exact: true })
  await shareButton.click()

  const dialog = page.getByRole('dialog', { name: 'Share GridSnap' })
  const qr = dialog.getByRole('img', { name: 'Scan to open GridSnap' })
  await expect(qr).toBeVisible()
  await expect(qr.locator('image')).toHaveAttribute('href', /favicon\.svg$/)
  const offset = await qr.evaluate((svg: SVGSVGElement) => {
    const logo = svg.querySelector('image')!
    const { width, height } = svg.viewBox.baseVal
    return {
      x: logo.x.baseVal.value + logo.width.baseVal.value / 2 - width / 2,
      y: logo.y.baseVal.value + logo.height.baseVal.value / 2 - height / 2,
    }
  })
  expect(offset.x).toBeCloseTo(0)
  expect(offset.y).toBeCloseTo(0)
  await expect(dialog.getByRole('textbox')).toHaveCount(0)
  await expect(dialog.getByRole('link')).toHaveCount(0)
  await expect(dialog.getByRole('heading', { name: 'Add to your home screen' })).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Save card' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('gridsnap-share.png')
  expect(await download.failure()).toBeNull()
  const png = await readFile((await download.path())!)
  expect(png.readUInt32BE(16)).toBe(720)
  expect(png.readUInt32BE(20)).toBeGreaterThan(960)
  await expect(dialog.getByRole('status')).toHaveText('Share card download started.')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(shareButton).toBeFocused()
})

test('allows retry when the native save sheet is cancelled', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: () => true },
      share: { value: async () => { throw new DOMException('Cancelled', 'AbortError') } },
    })
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const save = page.getByRole('button', { name: 'Save 9 tiles' })
  await save.click()
  await expect(page.getByRole('status').filter({ hasText: 'Save cancelled.' })).toBeVisible()
  await expect(save).toBeEnabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('keeps the header and share controls below the top safe area', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 })
  await page.goto('./')
  // Chromium cannot emulate the native status bar of an installed iOS app.
  await page.locator('html').evaluate(element => element.style.setProperty('--safe-area-top', '59px'))

  const header = page.getByRole('banner')
  expect((await header.boundingBox())?.y).toBeGreaterThanOrEqual(59)
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/)
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'default')

  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Share GridSnap' })
  expect((await dialog.boundingBox())?.y).toBeGreaterThanOrEqual(59)
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport()
})

test('locks page zoom only in standalone mode and keeps crop zoom available', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', {
      get: () => sessionStorage.getItem('standalone-test') === 'yes',
    })
  })
  await page.goto('./')
  const viewport = page.locator('meta[name="viewport"]')
  await expect(viewport).not.toHaveAttribute('content', /user-scalable=no/)
  await page.evaluate(() => sessionStorage.setItem('standalone-test', 'yes'))
  await page.reload()
  await expect(viewport).toHaveAttribute('content', /maximum-scale=1, user-scalable=no/)
  await expect(page.locator('html')).toHaveCSS('touch-action', 'pan-x pan-y')
  await page.setViewportSize({ width: 390, height: 600 })
  await page.locator('html').evaluate(element => element.style.setProperty('--safe-area-top', '59px'))
  expect((await page.getByRole('banner').boundingBox())?.y).toBeGreaterThanOrEqual(91)
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Share GridSnap' })
  expect((await dialog.boundingBox())?.y).toBeGreaterThanOrEqual(91)
  await dialog.getByRole('button', { name: 'Close' }).click()
  const gestures = await page.evaluate(() => ({
    modifiedWheel: window.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, cancelable: true })),
    plainWheel: window.dispatchEvent(new WheelEvent('wheel', { cancelable: true })),
    zoomShortcut: window.dispatchEvent(new KeyboardEvent('keydown', { key: '+', metaKey: true, cancelable: true })),
  }))
  expect(gestures).toEqual({ modifiedWheel: false, plainWheel: true, zoomShortcut: false })

  await page.getByRole('button', { name: 'Try the sample' }).click()
  await page.getByRole('slider', { name: 'Zoom' }).fill('1.5')
  await expect(page.getByText('1.5×')).toBeVisible()
})


test('downloads all nine numbered tiles together in one ZIP', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => false })
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save 9 tiles' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('gridsnap-tiles.zip')
  const entries = unzipSync(await readFile((await download.path())!))
  expect(Object.keys(entries)).toEqual(Array.from({ length: 9 }, (_, index) => `gridsnap-${index + 1}.jpg`))
  for (const bytes of Object.values(entries)) {
    expect(Array.from(bytes.subarray(0, 2))).toEqual([0xff, 0xd8])
  }
  await expect(page.getByRole('status').filter({ hasText: 'ZIP download started with 9 tiles' })).toBeVisible()
})

test('reuses generated tiles when system sharing needs a fresh tap', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      userAgent: { value: 'iPhone' },
      userActivation: { get: () => ({ isActive: sessionStorage.getItem('fresh-tap') === 'yes' }) },
      canShare: { value: () => true },
      share: { value: async ({ files }: ShareData) => {
        sessionStorage.setItem('shared-files', String(files?.length))
        await new Promise<void>(resolve => window.addEventListener('test-share-complete', () => resolve(), { once: true }))
      } },
    })
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  await page.getByRole('button', { name: 'Save 9 tiles' }).click()
  await expect(page.getByText('Your images are ready.', { exact: false })).toBeVisible()
  await page.evaluate(() => sessionStorage.setItem('fresh-tap', 'yes'))
  await page.getByRole('button', { name: 'Continue saving' }).click()
  await expect(page.getByText(/Save 9 Images.*down-arrow icon.*View More/)).toBeInViewport()
  await page.evaluate(() => window.dispatchEvent(new Event('test-share-complete')))
  await expect(page.getByText('Images handed off to your device.')).toBeInViewport()
  expect(await page.evaluate(() => sessionStorage.getItem('shared-files'))).toBe('9')
})


test('keeps the mobile crop and controls within one screen in iPhone Home Screen mode', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
  })
  await page.goto('./')
  await page.locator('html').evaluate(element => {
    element.style.setProperty('--safe-area-top', '59px')
    element.style.setProperty('--safe-area-bottom', '34px')
  })
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const overlay = page.getByTestId('grid-overlay')
  const save = page.getByRole('button', { name: 'Save 9 tiles' })
  const ratio = page.getByRole('button', { name: '9:16', exact: true })
  await expect.poll(async () => (await overlay.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(385)
  await expect(save).toBeInViewport({ ratio: 1 })
  await expect(ratio).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('slider', { name: 'Zoom' })).toBeInViewport({ ratio: 1 })
  const saveBox = (await save.boundingBox())!
  const stage = (await page.locator('.crop-stage').boundingBox())!
  expect(saveBox.y).toBeGreaterThanOrEqual(91)
  expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(stage.y)
  const ratioBox = (await ratio.boundingBox())!
  expect(ratioBox.y + ratioBox.height).toBeLessThanOrEqual(844 - 34)
  expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([390, 844])

  await ratio.click()
  await expect.poll(async () => {
    const bounds = await overlay.boundingBox()
    return bounds ? Math.abs(bounds.width / bounds.height - 9 / 16) : Infinity
  }).toBeLessThan(0.01)
  const portrait = (await overlay.boundingBox())!
  expect(portrait.height).toBeGreaterThanOrEqual(stage.height - 2)
})

test('keeps the framing and zoom when changing the number of square tiles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const slider = page.getByRole('slider', { name: 'Zoom' })
  await expect.poll(async () => Number(await slider.getAttribute('min'))).toBeLessThanOrEqual(0.8)
  await slider.fill('0.8')
  const image = page.locator('.reactEasyCrop_Image')
  const centered = (await image.boundingBox())!.x
  const cropper = page.getByTestId('cropper')
  await cropper.press('ArrowRight')
  await cropper.press('ArrowRight')
  await cropper.press('ArrowRight')
  const panned = (await image.boundingBox())!.x
  const reducedZoom = await slider.inputValue()
  expect(Number(reducedZoom)).toBeLessThan(1)
  expect(Math.abs(panned - centered)).toBeGreaterThan(2)
  await page.getByRole('button', { name: '2×2', exact: true }).click()
  await expect(slider).toHaveValue(reducedZoom)
  expect((await image.boundingBox())!.x).toBeCloseTo(panned)
  await expect(page.getByRole('button', { name: 'Save 4 tiles' })).toBeEnabled()

  await slider.fill('1.6')
  const increasedZoom = await slider.inputValue()
  expect(Number(increasedZoom)).toBeGreaterThan(1)
  await page.getByRole('button', { name: '2×3', exact: true }).click()
  await expect(slider).toHaveValue(increasedZoom)
  await expect(page.getByRole('button', { name: 'Save 6 tiles' })).toBeEnabled()
})

test('clears the current photo and returns home from a narrow editor', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Try the sample' }).click()
  const back = page.getByRole('button', { name: 'Clear photo and return home' })
  for (const button of [back, page.getByRole('button', { name: 'Change photo' }), page.getByRole('button', { name: 'Save 9 tiles' })]) {
    await expect(button).toBeInViewport({ ratio: 1 })
  }
  await page.getByRole('slider', { name: 'Zoom' }).fill('1.5')
  await back.click()
  await expect(page.getByRole('button', { name: 'Choose a photo' })).toBeVisible()
  await expect(page.getByTestId('grid-overlay')).toHaveCount(0)
  await page.locator('input[type=file]').setInputFiles('e2e/fixtures/test.png')
  await expect(page.getByRole('button', { name: '1×1', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('slider', { name: 'Zoom' })).toHaveValue('1')
})

test('hides installed-app scrollbars while keeping installation instructions scrollable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 470 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', {
      get: () => sessionStorage.getItem('standalone-test') === 'yes',
    })
  })
  await page.goto('./')
  const html = page.locator('html')
  await expect(html).not.toHaveCSS('scrollbar-width', 'none')
  await page.evaluate(() => sessionStorage.setItem('standalone-test', 'yes'))
  await page.reload()
  await expect(html).toHaveCSS('scrollbar-width', 'none')
  await expect(html).toHaveCSS('overscroll-behavior', 'none')
  await expect.poll(() => page.locator('.sample-tiles img').evaluate(image => {
    const style = getComputedStyle(image)
    return style.getPropertyValue('user-select') || style.getPropertyValue('-webkit-user-select')
  })).toBe('none')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveCSS('scrollbar-width', 'none')
  await expect(dialog).toHaveCSS('overscroll-behavior', 'none')
  await dialog.evaluate(element => { element.scrollTop = element.scrollHeight })
  await expect.poll(() => dialog.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
  await expect(dialog.getByText('Android · Chrome')).toBeInViewport()
})

test('uses the system share sheet to share a PNG without a URL payload', async ({ page }) => {
  await page.addInitScript(() => {
    const fetch = window.fetch.bind(window)
    const cardReady = new Promise<void>(resolve => window.addEventListener('test-prepare-card', () => resolve(), { once: true }))
    window.fetch = async (input, options) => {
      if (typeof input === 'string' && input.endsWith('/favicon.svg')) await cardReady
      return fetch(input, options)
    }
    Object.defineProperties(navigator, {
      canShare: { value: ({ files }: ShareData) => files?.[0]?.type === 'image/png' },
      share: { value: async (payload: ShareData) => {
        sessionStorage.setItem('share-payload', JSON.stringify({
          files: payload.files?.map(file => ({ name: file.name, type: file.type })),
          url: payload.url,
        }))
      } },
    })
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const actions = page.locator('.share-actions')
  await expect(actions).toHaveAttribute('aria-busy', 'true')
  await expect(actions.getByRole('button')).toHaveCount(0)
  const loadingBounds = await actions.boundingBox()
  await page.evaluate(() => window.dispatchEvent(new Event('test-prepare-card')))
  await expect(actions.getByRole('button', { name: 'Save card' })).toBeEnabled()
  expect(await actions.boundingBox()).toEqual(loadingBounds)
  await page.getByRole('button', { name: 'Share card' }).click()
  await expect(page.getByRole('status')).toHaveText('Card handed off to your device.')
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('share-payload')!))).toEqual({
    files: [{ name: 'gridsnap-share.png', type: 'image/png' }],
  })
})
