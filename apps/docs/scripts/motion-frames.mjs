// Frame sheet for a motion review: does something on a page, holds the motion it starts at 0, 25, 50, 75 and 100%, and
// saves one image per theme with the five frames side by side. A review aid, not a gate.
//
//   npm run motion-frames -w @werewolf-ui/docs -- <url> --click <selector> [--crop <selector>] [--before <selector>]
//
// --click: what starts the motion. --crop: the part to show (default: the clicked element's demo). --before: a first
// click, so the sheet can show the way back. Start the docs first. CHROME_PATH points at another Chromium build.
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { launch, loadChromium } from '../../../packages/cli/src/render-check.mjs'

const STEPS = [0, 0.25, 0.5, 0.75, 1]
const SETTLE_MS = 1500

const args = process.argv.slice(2)
const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const url = args[0]
const click = option('--click')
if (!url || url.startsWith('--') || !click) {
  console.error('Usage: npm run motion-frames -w @werewolf-ui/docs -- <url> --click <selector> [--crop <selector>] [--before <selector>]')
  process.exit(2)
}

// Pauses each new animation at its start, before a frame shows it.
function hold() {
  window.__held = new Set()
  const look = () => {
    for (const animation of document.getAnimations()) {
      if (window.__held.has(animation) || window.__before.has(animation)) continue
      animation.pause()
      animation.currentTime = 0
      window.__held.add(animation)
    }
    window.__looking = requestAnimationFrame(look)
  }
  window.__before = new Set(document.getAnimations())
  look()
}

function seek(step) {
  cancelAnimationFrame(window.__looking)
  const ends = [...window.__held].map(animation => Number(animation.effect.getComputedTiming().endTime)).filter(Number.isFinite)
  const total = Math.max(0, ...ends)
  // Never the very end: a finished exit removes its element.
  for (const animation of window.__held) animation.currentTime = Math.min(total * step, Number(animation.effect.getComputedTiming().endTime) - 0.01)
  return { total, count: window.__held.size }
}

const browser = await launch(await loadChromium({ projectRoot: process.cwd() }), process.env)
const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-frames-'))
try {
  for (const theme of ['dark', 'light']) {
    const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, colorScheme: theme })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'load' })
    await page.evaluate(mode => document.documentElement.setAttribute('data-theme', mode), theme)
    await page.waitForTimeout(SETTLE_MS)
    // The cookie notice would cover the demo.
    const reject = page.getByRole('button', { name: 'Reject', exact: true })
    if (await reject.count()) await reject.click()
    const before = option('--before')
    if (before) {
      await page.locator(before).first().click()
      await page.waitForTimeout(SETTLE_MS)
    }
    const target = page.locator(click).first()
    await target.scrollIntoViewIfNeeded()
    const crop = page.locator(option('--crop') ?? click).first()
    const box = await crop.boundingBox()
    if (!box) throw new Error(`Nothing to show for ${option('--crop') ?? click}.`)
    const clip = { x: Math.max(0, box.x - 16), y: Math.max(0, box.y - 16), width: box.width + 32, height: Math.min(900 - Math.max(0, box.y - 16), box.height + 160) }
    await page.evaluate(hold)
    await target.click()
    await page.waitForTimeout(200)
    const frames = []
    let found
    for (const step of STEPS) {
      found = await page.evaluate(seek, step)
      frames.push((await page.screenshot({ clip, animations: 'allow' })).toString('base64'))
    }
    if (found.count === 0) console.error(`${theme}: the click started no motion.`)
    const sheet = await context.newPage()
    await sheet.setContent(`<body style="margin:0"><main style="display:flex;gap:8px;padding:8px;width:max-content;font:12px monospace;background:#888">${frames
      .map((frame, index) => `<figure style="margin:0"><figcaption>${STEPS[index] * 100}% ${Math.round(found.total * STEPS[index])}ms</figcaption><img src="data:image/png;base64,${frame}"></figure>`)
      .join('')}</main></body>`)
    const file = path.join(folder, `${theme}.png`)
    await sheet.locator('main').screenshot({ path: file })
    console.log(`${theme}: ${found.count} animation(s), ${Math.round(found.total)}ms: ${file}`)
    await context.close()
  }
} finally {
  await browser.close()
}
