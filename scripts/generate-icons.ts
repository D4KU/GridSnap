/**
 * Generate app icons using Playwright to render an SVG design.
 * Run: pnpm run generate:icons
 */
import { chromium } from '@playwright/test'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const ICON_SVG = readFileSync(resolve(__dirname, '../public/favicon.svg'), 'utf8')

const HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>*{margin:0;padding:0;box-sizing:border-box;background:transparent}</style>
</head>
<body>
${ICON_SVG}
</body>
</html>`

const SIZES = [512, 192, 180]

async function generate() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  mkdirSync(resolve(__dirname, '../public/icons'), { recursive: true })

  for (const size of SIZES) {
    await page.setViewportSize({ width: size, height: size })
    await page.setContent(HTML)
    await page.locator('svg').evaluate((el, s) => {
      el.setAttribute('width', String(s))
      el.setAttribute('height', String(s))
    }, size)

    const buf = await page.locator('svg').screenshot({ type: 'png', omitBackground: true })
    const out = resolve(__dirname, `../public/icons/icon-${size}.png`)
    writeFileSync(out, buf)
    console.log(`✓ icon-${size}.png`)
  }

  await browser.close()
  console.log('Done.')
}

generate().catch(err => { console.error(err); process.exit(1) })
