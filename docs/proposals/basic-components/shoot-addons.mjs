import { chromium } from "playwright"

const out = process.argv[2]
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })

async function shoot(url, anchor, name) {
  for (const theme of ["dark", "light"]) {
    await page.goto(url, { waitUntil: "networkidle" })
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t
      document.querySelectorAll("nextjs-portal").forEach((n) => n.remove())
    }, theme)
    const box = await page.locator(anchor).evaluate((el) => {
      const wrap = el.closest(".max-w-sm")?.parentElement?.closest(".max-w-sm") ?? el.closest(".max-w-sm")
      wrap.scrollIntoView({ block: "center" })
      const r = wrap.getBoundingClientRect()
      return { x: r.x - 24, y: r.y - 24, width: r.width + 48, height: r.height + 48 }
    })
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/${name}-${theme}.png`, clip: box })
  }
}

await shoot("http://localhost:3100/en/components/input", "#workspace-url", "input-fixed-text")
await shoot("http://localhost:3100/en/components/textarea", "#bio", "textarea-count")
await browser.close()
