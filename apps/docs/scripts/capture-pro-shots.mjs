// Takes the three Pro showcase screenshots on the homepage (files, cash-health and board, as .webp files in
// components/home/showcase-shots): each Pro render page opened in dark at the dashboard canvas size, at 2x, once the
// page has hydrated and its fades have finished.
//
//   npm run capture:pro-shots -w @werewolf-ui/docs -- [--out <dir>]
//
// PRO_ORIGIN picks the site (default https://www.werewolf-ui.dev). The browser is not bundled: playwright-core from
// the app, or CHROME_PATH. The webp files are written by sharp, which Next.js already installs; no new dependency.
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadChromium } from '../../../packages/cli/src/render-check.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SCREENS = ['files', 'cash-health', 'board']
const CANVAS = { width: 1280, height: 800 }
const origin = (process.env.PRO_ORIGIN || 'https://www.werewolf-ui.dev').replace(/\/$/, '')
const outFlag = process.argv.indexOf('--out')
const outDir = path.resolve(outFlag > -1 ? process.argv[outFlag + 1] : path.join(root, 'components/home/showcase-shots'))

const sharp = createRequire(import.meta.url)('sharp')
const chromium = await loadChromium({ projectRoot: root })
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) })
try {
  await fs.mkdir(outDir, { recursive: true })
  for (const screen of SCREENS) {
    const context = await browser.newContext({ viewport: CANVAS, deviceScaleFactor: 2, colorScheme: 'dark' })
    const page = await context.newPage()
    await page.goto(`${origin}/pro/render/screens/${screen}?theme=dark`, { waitUntil: 'networkidle' })
    await page.waitForSelector('[data-render]', { timeout: 30000 })
    // Later panels stay at opacity 0 until they enter the view. This shot is only the first screen, so those panels are left out.
    await page.waitForFunction(
      () => [...document.querySelectorAll('[data-slot="page-transition"], [data-slot="reveal"]')].every((el) => {
        const box = el.getBoundingClientRect()
        const visible = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)
        const inShot = box.height > 0 && visible / box.height >= 0.15
        return !inShot || getComputedStyle(el).opacity === '1'
      }),
      undefined,
      { timeout: 30000 },
    )
    // Chart series draw in after the panel is shown. Wait them out so the shot is the settled screen.
    await page.waitForTimeout(2500)
    const png = await page.screenshot({ type: 'png' })
    const file = path.join(outDir, `${screen}.webp`)
    await sharp(png).webp({ quality: 90 }).toFile(file)
    console.log(`${screen}: ${file}`)
    await context.close()
  }
} finally {
  await browser.close()
}
