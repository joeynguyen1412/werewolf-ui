// Plays apps/docs/test/resizable-panels-scenarios.json in Chromium and verifies browser-only cursor, :focus-visible,
// pointer capture release, and narrow hit-area geometry. About 35s.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/resizable-panels-scenarios.json", import.meta.url),
  files: ["resizable-panels.tsx", "resizable-panels.vue", "resizable-panels.svelte"],
})
const scenarioExit = process.exitCode ?? 0

const browser = await start()
let browserFailed = 0
try {
  const files = ["resizable-panels.tsx", "resizable-panels.vue", "resizable-panels.svelte"]
  for (const file of files) {
    const check = async (name, { props, dir } = {}, run) => {
      const { page, errors } = await browser.scene(file, { props })
      try {
        if (dir) await page.evaluate((value) => { document.documentElement.dir = value }, dir)
        await run(page)
        assert.deepEqual(errors, [])
        console.log(`${file}: ${name}: ok`)
      } catch (error) {
        browserFailed++
        console.error(`${file}: ${name}: ${why(error)}`)
      } finally {
        await page.context().close()
      }
    }

    await check("splitter.orientation: cursor matches horizontal, vertical and RTL", {}, async (page) => {
      const handle = page.locator('[aria-label="Resize list"]')
      assert.equal(await handle.evaluate((el) => getComputedStyle(el).cursor), "col-resize")
      await page.evaluate(() => { document.documentElement.dir = "rtl" })
      assert.equal(await handle.evaluate((el) => getComputedStyle(el).cursor), "col-resize")
      await page.evaluate(() => window.set({ orientation: "vertical" }))
      await page.waitForTimeout(50)
      assert.equal(await handle.evaluate((el) => getComputedStyle(el).cursor), "row-resize")
    })

    await check("splitter.pointer: narrow hit-area drag, capture release on cancel, and preserved total width", {}, async (page) => {
      const handle = page.locator('[aria-label="Resize list"]')
      const group = page.locator('[data-slot="resizable-panel-group"]')
      const box = await handle.boundingBox()
      // Press 6px off-center inside the ::before hit area (size-target-min = 24px).
      await page.mouse.move(box.x + box.width / 2 + 6, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2 + 46, box.y + box.height / 2)
      assert.equal(await handle.getAttribute("aria-valuenow"), "50")
      const capturedDuringDrag = await handle.evaluate((el) => el.hasPointerCapture(window.lastPointerId))
      assert.equal(capturedDuringDrag, true)
      await handle.evaluate((el) => {
        el.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: window.lastPointerId, pointerType: "mouse" }))
      })
      const capturedAfterCancel = await handle.evaluate((el) => el.hasPointerCapture(window.lastPointerId))
      assert.equal(capturedAfterCancel, false)
      await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 2)
      assert.equal(await handle.getAttribute("aria-valuenow"), "50")
      await page.mouse.up()
      const widths = await group.evaluate((el) => [...el.querySelectorAll('[data-slot="resizable-panel"]')].map((p) => p.getBoundingClientRect().width))
      assert.ok(Math.abs(widths[0] + widths[1] - 399) <= 2, `total width ${widths[0] + widths[1]}`)
    })

    await check("splitter.pointer-focus: pointer drag keeps focus without :focus-visible ring", {}, async (page) => {
      const handle = page.locator('[aria-label="Resize list"]')
      const box = await handle.boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2)
      await page.mouse.up()
      const state = await handle.evaluate((el) => ({
        focused: el === document.activeElement,
        focusVisible: el.matches(":focus-visible"),
        selection: getSelection()?.toString() ?? "",
      }))
      assert.deepEqual(state, { focused: true, focusVisible: false, selection: "" })
      await page.keyboard.press("ArrowRight")
      assert.equal(await handle.getAttribute("aria-valuenow"), "55")
    })

    await check("splitter.pointer-focus: Tab gives :focus-visible ring", {}, async (page) => {
      await page.locator("#before").focus()
      await page.keyboard.press("Tab")
      const handle = page.locator('[aria-label="Resize list"]')
      assert.deepEqual(
        await handle.evaluate((el) => ({ focused: el === document.activeElement, focusVisible: el.matches(":focus-visible") })),
        { focused: true, focusVisible: true },
      )
    })
  }
} finally {
  await browser.stop()
}

process.exitCode = scenarioExit || browserFailed ? 1 : 0
