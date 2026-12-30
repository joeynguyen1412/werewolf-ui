// The sliding selection mark after the page changes direction. Items move to the other side without changing size, so no
// size observer says so, and jsdom has no layout to move them in.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const { scene, stop } = await start()
let failed = false

/** Every indicator with how far its box is from the marked item beside it, and where that item is. */
const measure = page =>
  page.evaluate(() => {
    const MARKS = [
      ["tabs-indicator", "tabs-list", '[role="tab"][aria-selected="true"]'],
      ["toggle-group-indicator", "toggle-group", '[data-slot="toggle-group-item"][data-state="on"]'],
      ["bottom-nav-indicator", "bottom-nav", '[data-slot="bottom-nav-item"][aria-current="page"]'],
      ["sidebar-indicator", "sidebar-content", '[data-slot="sidebar-item"][aria-current="page"]'],
      ["navbar-indicator", "navbar-list", "[data-current]"],
    ]
    return MARKS.flatMap(([indicator, container, selected]) =>
      [...document.querySelectorAll(`[data-slot="${indicator}"]`)].map((mark, at) => {
        const item = mark.closest(`[data-slot="${container}"]`).querySelector(selected)
        const [a, b] = [mark.getBoundingClientRect(), item.getBoundingClientRect()]
        // A bar beside a vertical list follows the item up and down only, and any other mark follows it across.
        const vertical = a.width < b.width / 2
        let left = b.left
        let width = b.width
        if (!vertical && indicator === "bottom-nav-indicator") {
          const list = mark.parentElement
          const listBox = list.getBoundingClientRect()
          const style = getComputedStyle(list)
          const inset = parseFloat(style.paddingTop) || 0
          const overhang = Math.max(0, (parseFloat(style.paddingLeft) || 0) - inset)
          if (overhang > 0) {
            const start = Math.max(listBox.left + inset, b.left - overhang)
            const end = Math.min(listBox.right - inset, b.right + overhang)
            left = start
            width = end - start
          }
        }
        const off = vertical ? [a.top - b.top, a.height - b.height] : [a.left - left, a.width - width]
        return { name: `${indicator} ${at + 1}`, off: Math.round(Math.max(...off.map(Math.abs))), at: Math.round(b.left) }
      }),
    )
  })

/** `#app` is an ancestor of every component and not the root element, so both places a page sets `dir` are covered. */
const STEPS = [
  ["html", "rtl"],
  ["html", "ltr"],
  ["#app", "rtl"],
  ["#app", null],
  ["html", "rtl"],
  ["html", null],
]

const wanted = process.argv[2]
const FRAMEWORKS = { react: "tsx", vue: "vue", svelte: "svelte" }

try {
  for (const file of Object.values(FRAMEWORKS).map(extension => `indicator-direction.${extension}`)) {
    if (wanted && !file.endsWith(FRAMEWORKS[wanted])) continue
    const session = await scene(file)
    try {
      const { page } = session
      await page.waitForTimeout(500)
      const before = await measure(page)
      assert.equal(before.length, 7, `every indicator is drawn, got ${before.map(mark => mark.name).join(", ")}`)
      const moved = new Set()
      const wrong = []
      for (const [target, direction] of STEPS) {
        await page.evaluate(
          ([target, direction]) => {
            const element = document.querySelector(target)
            if (direction) element.setAttribute("dir", direction)
            else element.removeAttribute("dir")
          },
          [target, direction],
        )
        await page.waitForTimeout(500)
        const marks = await measure(page)
        marks.forEach((mark, at) => mark.at !== before[at].at && moved.add(mark.name))
        wrong.push(...marks.filter(mark => mark.off > 1).map(mark => `${target} dir=${direction}: ${mark.name} is ${mark.off}px off`))
        await session.shot(`${file}-${target.replace("#", "")}-${direction}`)
      }
      assert.ok(moved.size >= 3, `items moved with the direction, so there was something to follow (${[...moved]})`)
      assert.deepEqual(wrong, [])
      assert.deepEqual(session.errors, [])
      console.log(`${file}: ok`)
    } catch (error) {
      failed = true
      console.error(`${file}: ${why(error)}`)
    }
    await session.page.context().close()
  }
} finally {
  await stop()
}
process.exitCode = failed ? 1 : 0
