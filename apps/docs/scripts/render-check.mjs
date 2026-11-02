// Render check (prototype, docs/proposals/render-check.md): open pages in a real browser, take screenshots at desktop
// and phone width in both themes, and report named findings that static lint can't see.
//
//   node apps/docs/scripts/render-check.mjs [--out <dir>] [--json] <url> [<url> ...]
//
// Start the docs first (npm run dev). CHROME_PATH points at another Chromium build if Playwright's own is missing.
// Findings are candidates for a person to look at, not a verdict: a clean report
// means none of these checks fired, not that the page is right.
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = name => {
  const i = args.indexOf(name)
  if (i === -1) return undefined
  const [value] = args.splice(i, 2).slice(1)
  return value
}
const json = args.includes('--json') && args.splice(args.indexOf('--json'), 1)
const out = flag('--out') ?? join(tmpdir(), `werewolf-render-check-${Date.now()}`)
const urls = args
if (urls.length === 0) {
  console.error('Usage: node apps/docs/scripts/render-check.mjs [--out <dir>] [--json] <url> [<url> ...]')
  process.exit(2)
}

const VIEWS = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, touch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, touch: true },
]
const THEMES = ['dark', 'light']

/** Runs in the page. Every finding has a name, the element it is about and one line on what to look at. */
function inspect({ touch }) {
  const findings = []
  const label = el => {
    const slot = el.getAttribute('data-slot')
    const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `${el.tagName.toLowerCase()}${slot ? `[data-slot=${slot}]` : ''}${text ? ` "${text}"` : ''}`
  }
  const visible = el => {
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'
  }
  // Out of reach: inert or hidden from screen readers (a modal's background, a picture of a screen).
  const outOfReach = el => el.closest('[inert], [aria-hidden="true"]')
  // A picture of a screen is both: hidden from screen readers and inert. A modal's background is only inert.
  const inPicture = el => el.closest('[aria-hidden="true"]') && el.closest('[inert]')
  // Visually hidden on purpose, such as a skip link until it gets focus.
  const srOnly = el => {
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    return (r.width <= 1 && r.height <= 1) || s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)'
  }

  // overflow: the page scrolls sideways.
  const doc = document.documentElement
  if (doc.scrollWidth > doc.clientWidth + 1) findings.push({ name: 'overflow', where: 'page', note: `${doc.scrollWidth}px wide in a ${doc.clientWidth}px window` })

  // small-target: a control whose hit area (its box, or a ::before that extends it) is under the target size.
  const target = touch ? 44 : 24
  for (const el of document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="radio"], input:not([type="hidden"]), select, textarea')) {
    if (!visible(el) || outOfReach(el) || srOnly(el) || (el.closest('p, li, td, dd') && el.tagName === 'A')) continue
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') continue // replaced elements can't extend (DESIGN.md 9)
    const r = el.getBoundingClientRect()
    const before = getComputedStyle(el, '::before')
    const bw = before.content !== 'none' && before.position === 'absolute' ? Math.max(parseFloat(before.minWidth) || 0, parseFloat(before.width) || 0) : 0
    const bh = before.content !== 'none' && before.position === 'absolute' ? Math.max(parseFloat(before.minHeight) || 0, parseFloat(before.height) || 0) : 0
    const w = Math.max(r.width, bw)
    const h = Math.max(r.height, bh)
    if (w < target - 0.5 || h < target - 0.5) findings.push({ name: 'small-target', where: label(el), note: `${Math.round(w)}x${Math.round(h)}px, needs ${target}px` })
  }

  // heading-in-picture: a heading inside an inert or hidden picture of a screen joins the page outline.
  for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) if (visible(h) && inPicture(h)) findings.push({ name: 'heading-in-picture', where: label(h), note: 'use a paragraph inside a picture of a screen' })

  // hidden-text: text that is laid out but fully transparent once the page has settled (a reveal that never ran).
  for (const el of document.querySelectorAll('main h1, main h2, main h3, main p')) {
    if (!visible(el) || outOfReach(el)) continue
    let node = el
    let opacity = 1
    while (node && node !== document.body) {
      opacity *= parseFloat(getComputedStyle(node).opacity)
      node = node.parentElement
    }
    if (opacity < 0.05) findings.push({ name: 'hidden-text', where: label(el), note: 'transparent after the page settled' })
  }

  // near-tangent: two framed boxes stacked in one column whose left or right edges are 1 to 3px apart.
  const framed = [...document.querySelectorAll('main *')].filter(el => {
    if (!visible(el) || outOfReach(el)) return false
    const s = getComputedStyle(el)
    return parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderBottomWidth) > 0 && parseFloat(s.borderLeftWidth) > 0 && el.getBoundingClientRect().width > 120
  })
  const rects = framed.map(el => [el, el.getBoundingClientRect()])
  const seen = new Set()
  for (const [a, ra] of rects) {
    for (const [b, rb] of rects) {
      if (a === b || a.contains(b) || b.contains(a) || a.parentElement !== b.parentElement) continue
      const stacked = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) > 40
      if (!stacked) continue
      for (const [edge, d] of [['left', Math.abs(ra.left - rb.left)], ['right', Math.abs(ra.right - rb.right)]]) {
        const key = [label(a), label(b), edge].sort().join('|')
        if (d > 0.5 && d <= 3.5 && !seen.has(key)) {
          seen.add(key)
          findings.push({ name: 'near-tangent', where: `${label(a)} / ${label(b)}`, note: `${edge} edges ${d.toFixed(1)}px apart: line them up or part them by a gap` })
        }
      }
    }
  }
  return findings
}

await mkdir(out, { recursive: true })
// CHROME_PATH picks a Chromium other than the one this Playwright version downloads.
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined })
const report = []
try {
  for (const url of urls) {
    for (const view of VIEWS) {
      for (const theme of THEMES) {
        const context = await browser.newContext({ viewport: view.viewport, hasTouch: view.touch, isMobile: view.touch, colorScheme: theme })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        await page.goto(url, { waitUntil: 'networkidle' })
        await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme)
        await page.evaluate(() => document.fonts.ready)
        // Let the page hydrate before scrolling, or content that reveals on scroll is caught waiting.
        await page.waitForTimeout(2500)
        // Scroll through once so content that reveals on scroll gets its chance, then settle at the top.
        const height = await page.evaluate(() => document.documentElement.scrollHeight)
        for (let y = 0; y < height; y += view.viewport.height / 2) {
          await page.evaluate(top => window.scrollTo(0, top), y)
          await page.waitForTimeout(150)
        }
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.waitForTimeout(800)
        const findings = await page.evaluate(inspect, { touch: view.touch })
        for (const message of errors) findings.push({ name: 'page-error', where: 'page', note: message })
        const shot = join(out, `${new URL(url).pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home'}-${view.name}-${theme}.png`)
        await page.screenshot({ path: shot, fullPage: true })
        report.push({ url, view: view.name, theme, screenshot: shot, findings })
        await context.close()
      }
    }
  }
} finally {
  await browser.close()
}

await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2))
if (json) console.log(JSON.stringify(report, null, 2))
else {
  for (const run of report) {
    console.log(`${run.url} ${run.view} ${run.theme}: ${run.findings.length ? `${run.findings.length} finding(s)` : 'none'}`)
    const counts = new Map()
    for (const f of run.findings) {
      const key = `${f.name} ${f.where}`
      if (counts.has(key)) continue
      counts.set(key, true)
      console.log(`  ${f.name}: ${f.where}: ${f.note}`)
    }
  }
  console.log(`Screenshots and report.json in ${out}`)
}
process.exitCode = report.some(run => run.findings.length) ? 1 : 0
