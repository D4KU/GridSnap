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
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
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
  await expect(dialog.getByRole('textbox', { name: 'App link' })).toHaveValue('https://kingson4wu.github.io/GridSnap/')
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Save card' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('gridsnap-share.png')
  expect(await download.failure()).toBeNull()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(shareButton).toBeFocused()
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
