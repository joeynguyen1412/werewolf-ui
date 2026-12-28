// Where a BottomNav count sits on its icon. jsdom has no layout, so only a browser can say what the badge covers.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const { scene, stop } = await start()
let failed = false

/** One record per marked item: the icon, the mark, and what the mark must stay inside or clear of. */
const measure = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-slot="bottom-nav-item"]')].flatMap(item => {
      const icon = item.firstElementChild
      const badge = [...icon.children].find(child => child.dataset.slot !== "bottom-nav-icons" && child.tagName === "SPAN")
      if (!badge) return []
      const box = element => element.getBoundingClientRect().toJSON()
      const label = item.querySelector('[data-slot="bottom-nav-label"]')
      return [
        {
          bar: item.closest("nav").getAttribute("aria-label"),
          text: badge.textContent,
          dot: badge.dataset.slot === "bottom-nav-dot",
          icon: box(item.querySelector("svg")),
          badge: box(badge),
          item: box(item),
          list: box(item.closest("ul")),
          gap: parseFloat(getComputedStyle(item.closest("ul")).columnGap) || 0,
          label: label && getComputedStyle(label).position !== "absolute" ? box(label) : null,
          alone: item.closest("ul").querySelectorAll('[data-slot="bottom-nav-item"]').length === 1,
          // The far end answers a hit test only when no ancestor has cut it off.
          whole: [0.15, 0.85].every(at => badge.contains(document.elementFromPoint(box(badge).left + box(badge).width * at, box(badge).top + box(badge).height / 2))),
        },
      ]
    }),
  )

const overlap = (a, b) => ({ x: Math.min(a.right, b.right) - Math.max(a.left, b.left), y: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) })
const within = (inner, outer) => inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5

function check(marks, direction) {
  const counts = marks.filter(mark => !mark.dot)
  assert.ok(counts.length >= 10, "every count is drawn")
  // Seen from the start edge of the icon, so the same numbers hold in both directions.
  const lead = mark => Math.round(direction === "rtl" ? mark.icon.right - mark.badge.right : mark.badge.left - mark.icon.left)
  assert.deepEqual([...new Set(counts.map(lead))], [12], "every count starts at one place on its icon and grows away from it")
  for (const mark of counts) {
    const name = `${mark.bar}: ${mark.text}`
    const covered = overlap(mark.icon, mark.badge)
    assert.ok(covered.x <= 8.5 && covered.y <= 8.5, `${name} covers ${covered.x} by ${covered.y} of the icon`)
    assert.ok(mark.whole, `${name} is cut off`)
    // Three digits may reach a pixel past the curve of a round bar; nothing clips them there.
    if (mark.text.length < 3) assert.ok(within(mark.badge, mark.list), `${name} leaves the bar`)
    const beside = mark.badge.left >= mark.item.left - mark.gap && mark.badge.right <= mark.item.right + mark.gap
    assert.ok(mark.alone || beside, `${name} reaches the next item`)
    if (mark.label) assert.ok(overlap(mark.label, mark.badge).y <= 0, `${name} touches the label`)
  }
}

const wanted = process.argv[2]
const FRAMEWORKS = { react: "tsx", vue: "vue", svelte: "svelte" }

try {
  for (const file of Object.values(FRAMEWORKS).map(extension => `bottom-nav-badge.${extension}`)) {
    if (wanted && !file.endsWith(FRAMEWORKS[wanted])) continue
    for (const theme of ["dark", "light"]) {
      const session = await scene(file, { view: "phone", theme, scale: 2 })
      try {
        const { page } = session
        await page.setViewportSize({ width: 393, height: 852 })
        for (const direction of ["ltr", "rtl"]) {
          await page.evaluate(direction => (document.documentElement.dir = direction), direction)
          await page.waitForTimeout(500)
          await session.shot(`${file}-${direction}`)
          check(await measure(page), direction)
          console.log(`${file} ${theme} ${direction}: ok`)
        }
        assert.deepEqual(session.errors, [])
      } catch (error) {
        failed = true
        console.error(`${file} ${theme}: ${why(error)}`)
      }
      await session.page.context().close()
    }
  }
} finally {
  await stop()
}
process.exitCode = failed ? 1 : 0
