import { chromium } from "playwright"

const out = process.argv[2]
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })

async function shoot(url, locate, name) {
  for (const theme of ["dark", "light"]) {
    await page.goto(url, { waitUntil: "networkidle" })
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t
      document.querySelectorAll("nextjs-portal").forEach((n) => n.remove())
    }, theme)
    const box = await page.evaluate(locate)
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/${name}-${theme}.png`, clip: box })
  }
}

await shoot(
  "http://localhost:3100/en/components/radio-group",
  () => {
    const el = document.querySelector('[data-slot="radio-group"][data-variant="card"]')
    el.scrollIntoView({ block: "center" })
    const r = el.getBoundingClientRect()
    return { x: r.x - 24, y: r.y - 24, width: r.width + 48, height: r.height + 48 }
  },
  "radio-card"
)
await shoot(
  "http://localhost:3100/en/components/field",
  () => {
    const marker = document.querySelector('[data-slot="label-marker"]')
    const field = marker.closest('[data-slot="field"]')
    field.scrollIntoView({ block: "center" })
    const r = field.getBoundingClientRect()
    return { x: r.x - 24, y: r.y - 24, width: r.width + 48, height: r.height + 48 }
  },
  "label-required"
)
await browser.close()
