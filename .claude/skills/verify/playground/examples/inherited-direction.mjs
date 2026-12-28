// Tabs, ToggleGroup and RadioGroup with no `dir` prop, in a page that is right to left from the start or turns so later: the items
// stand in the page's order and the arrow keys follow it. jsdom has no layout to read the order from.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const { scene, stop } = await start()
let failed = false

/** Rows that follow the page, and rows that name their own direction. */
const INHERITED = ["radio", "tabs", "segmented", "group", "multiple"]
const OWN = { "tabs-ltr": "ltr", "tabs-rtl": "rtl", "group-ltr": "ltr", "group-rtl": "rtl" }

/** What each row looks like (the order of its items) and does (where ArrowRight goes from the first of three). */
async function read(page) {
  const state = {}
  for (const id of [...INHERITED, ...Object.keys(OWN)]) {
    const items = page.getByTestId(id).locator("button")
    const [first, second] = await Promise.all([items.nth(0).boundingBox(), items.nth(1).boundingBox()])
    await items.nth(0).focus()
    await page.keyboard.press("ArrowRight", id === "radio" ? { delay: 80 } : {})
    await page.waitForTimeout(50)
    const at = await items.evaluateAll(list => list.indexOf(document.activeElement))
    if (id === "radio") assert.equal(await items.nth(at).getAttribute("aria-checked"), "true")
    state[id] = `${first.x < second.x ? "ltr" : "rtl"} layout, ${{ 1: "ltr", 2: "rtl" }[at] ?? `item ${at}`} arrows`
  }
  return state
}

const expected = page => {
  const all = { ...Object.fromEntries(INHERITED.map(id => [id, page])), ...OWN }
  return Object.fromEntries(Object.entries(all).map(([id, dir]) => [id, `${dir} layout, ${dir} arrows`]))
}

/** `#app` is an ancestor of every row and not the root element, so both places a page sets `dir` are covered. */
const STEPS = [
  [null, null, "ltr"],
  ["html", "rtl", "rtl"],
  ["html", "ltr", "ltr"],
  ["#app", "rtl", "rtl"],
  ["#app", null, "ltr"],
  ["html", null, "ltr"],
]

const wanted = process.argv[2]
const FRAMEWORKS = { react: "tsx", vue: "vue", svelte: "svelte" }

try {
  for (const file of Object.values(FRAMEWORKS).map(extension => `inherited-direction.${extension}`)) {
    if (wanted && !file.endsWith(FRAMEWORKS[wanted])) continue
    const wrong = []
    const errors = []
    try {
      const changed = await scene(file)
      for (const [target, direction, now] of STEPS) {
        if (target) {
          await changed.page.evaluate(
            ([target, direction]) => {
              const element = document.querySelector(target)
              if (direction) element.setAttribute("dir", direction)
              else element.removeAttribute("dir")
            },
            [target, direction],
          )
          await changed.page.waitForTimeout(100)
        }
        const state = await read(changed.page)
        for (const [id, value] of Object.entries(expected(now)))
          if (state[id] !== value) wrong.push(`${target ?? "at mount"} dir=${direction}: ${id} has ${state[id]}`)
      }
      await changed.shot(`${file}-changed`)

      const mounted = await scene(file, { props: { dir: "rtl" } })
      await mounted.page.waitForTimeout(100)
      await mounted.shot(`${file}-mounted-rtl`)
      const state = await read(mounted.page)
      for (const [id, value] of Object.entries(expected("rtl")))
        if (state[id] !== value) wrong.push(`mounted rtl: ${id} has ${state[id]}`)

      errors.push(...changed.errors, ...mounted.errors)
      await changed.page.context().close()
      await mounted.page.context().close()
      assert.deepEqual(wrong, [])
      assert.deepEqual(errors, [])
      console.log(`${file}: ok`)
    } catch (error) {
      failed = true
      console.error(`${file}: ${why(error)}`)
      for (const line of wrong) console.error(`  ${line}`)
    }
  }
} finally {
  await stop()
}
process.exitCode = failed ? 1 : 0
