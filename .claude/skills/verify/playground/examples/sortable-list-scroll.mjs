// What the page does when rows move under the focused element, which jsdom cannot show: it has no scrolling.
// An order the app sets keeps focus and leaves the page where it is, also with the list out of view and after a keyboard
// move. A row the person moves with the keyboard stays in view. About 25s.
import assert from "node:assert/strict"
import { start } from "../browser.mjs"

const files = ["sortable-list.tsx", "sortable-list.vue", "sortable-list.svelte"]
const rows = (count, field) => Array.from({ length: count }, (_, i) => ({ value: `r${i}`, label: `Row ${i}`, field }))
const browser = await start()
let failed = 0
try {
  for (const file of files) {
    console.log(`checking ${file}`)
    for (const field of [false, true]) {
      for (const [name, order] of [["swapped", [1, 0, 2, 3]], ["rotated", [1, 2, 3, 0]], ["reversed", [3, 2, 1, 0]]]) {
        const items = rows(4, field)
        const { page } = await browser.scene(file, { props: { items, value: items.map(item => item.value) } })
        const focused = page.getByRole(field ? "textbox" : "button", { name: field ? "Note Row 0" : "Move Row 0" })
        await focused.focus()
        await page.evaluate(() => { document.body.style.paddingBottom = "4000px"; scrollTo(0, 2000) })
        await page.evaluate(value => window.set({ value }), order.map(i => `r${i}`))
        await page.waitForTimeout(100)
        const result = { scrollY: await page.evaluate(() => scrollY), focus: await focused.evaluate(element => element === document.activeElement) }
        try {
          assert.deepEqual(result, { scrollY: 2000, focus: true })
        } catch {
          failed++
          console.log(`FAIL ${file}: app order ${name}, focus in ${field ? "a row's input" : "a handle"}: expected {"scrollY":2000,"focus":true}, actual ${JSON.stringify(result)}`)
        }
        await page.context().close()
      }
    }
    for (const [name, key, from] of [["down", "ArrowDown", 0], ["up", "ArrowUp", 19]]) {
      const items = rows(20)
      const { page } = await browser.scene(file, { props: { items, value: items.map(item => item.value) } })
      await page.setViewportSize({ width: 800, height: 300 })
      const handle = page.getByRole("button", { name: `Move Row ${from}`, exact: true })
      await handle.focus()
      await page.keyboard.press("Space")
      for (let press = 0; press < 12; press++) await page.keyboard.press(key)
      await page.waitForTimeout(100)
      const seen = await handle.evaluate(element => element.getBoundingClientRect().bottom > 0 && element.getBoundingClientRect().top < innerHeight)
      if (!seen) {
        failed++
        console.log(`FAIL ${file}: 12 presses ${name}: scrollY ${await page.evaluate(() => Math.round(scrollY))}, expected the row in view, actual out of view`)
      }
      // The row is still picked up: an order the app sets now must not bring the page back to it.
      await page.evaluate(() => { document.body.style.paddingBottom = "4000px"; scrollTo(0, 2000) })
      await page.evaluate(value => window.set({ value }), items.map(item => item.value).reverse())
      await page.waitForTimeout(100)
      const after = await page.evaluate(() => scrollY)
      if (after !== 2000) {
        failed++
        console.log(`FAIL ${file}: app order after moving ${name}: expected scrollY 2000, actual ${after}`)
      }
      await page.context().close()
    }
  }
  console.log(failed ? `${failed} scroll checks failed` : "scroll checks passed")
  process.exitCode = failed ? 1 : 0
} finally {
  await browser.stop()
}
