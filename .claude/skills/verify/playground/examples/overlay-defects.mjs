// Touch interactions on Select and modal/non-modal Popover in Chromium:
// 1. Tap, long press and swipe behind an open React Select list must close it and press nothing behind it.
// 2. Tap on an open Popover's own trigger must close it (both modal and non-modal, and even when onInteractOutside
//    prevents default), and a second tap reopens it.
// 3. Tap and long press behind a modal Popover must close only the Popover and press nothing behind it.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const [only, words = ""] = process.argv.slice(2)
const concurrency = Number(process.env.WW_CONCURRENCY) || 1
const files = ["overlay-defects.tsx", "overlay-defects.vue", "overlay-defects.svelte"].filter(file => !only || file.endsWith(only === "react" ? "tsx" : only))
const browser = await start()
const queue = []
let failed = 0
let checks = 0

function run(file, props, name, steps) {
  if (name.includes(words)) queue.push(() => check(file, props, name, steps))
}

async function check(file, props, name, steps) {
  const { page, errors } = await browser.scene(file, { props, view: "phone" })
  page.setDefaultTimeout(5_000)
  const settle = () => page.waitForTimeout(450)
  const touch = async (locator, { held = 60, swipe = false } = {}) => {
    const box = await locator.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const cdp = await page.context().newCDPSession(page)
    const send = (type, dy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: dy === undefined ? [] : [{ x, y: y + dy }] })
    await send("touchStart", 0)
    if (swipe) for (const dy of [30, 60, 90, 120]) await send("touchMove", dy)
    else await page.waitForTimeout(held)
    await send("touchEnd")
    await cdp.detach()
    await settle()
  }
  const clicks = () => page.getByTestId("clicks").textContent().then(Number)
  const behind = page.getByTestId("behind")
  const selectTrigger = page.getByRole("combobox", { name: "Role", includeHidden: true })
  const popoverTrigger = page.getByRole("button", { name: "Share", includeHidden: true })
  const openSelectCount = () => page.locator('[role="listbox"]:not([data-state="closed"])').count()
  const openPopoverCount = () => page.locator('[data-slot="popover-content"]:not([data-state="closed"])').count()

  checks += 1
  try {
    await steps({ page, settle, touch, clicks, behind, selectTrigger, popoverTrigger, openSelectCount, openPopoverCount })
    assert.deepEqual(errors, [])
  } catch (error) {
    failed += 1
    console.log(`FAIL ${name}: ${why(error).split("\n")[0]}`)
  }
  await page.context().close()
}

try {
  for (const file of files) {
    const framework = file.split(".")[1]

    // Defect 1: React Select long-press leak (plus tap & swipe parity on React; tap & long press on Vue).
    const selectGestures = file.endsWith(".tsx")
      ? [["tap", {}], ["long press", { held: 900 }], ["swipe", { swipe: true }]]
      : file.endsWith(".vue")
        ? [["tap", {}], ["long press", { held: 900 }]]
        : []
    for (const [gesture, how] of selectGestures) {
      run(file, {}, `${framework} Select: ${gesture} behind open list closes it and presses nothing`, async ({ page, touch, clicks, behind, selectTrigger, openSelectCount }) => {
        await touch(selectTrigger)
        assert.equal(await openSelectCount(), 1, "select did not open")
        const before = await clicks()
        await touch(behind, how)
        await page.waitForTimeout(500)
        assert.equal(await clicks(), before, `${gesture}: the button behind the list was pressed`)
        assert.equal(await openSelectCount(), 0, `${gesture}: the list stayed open`)
        await touch(behind)
        assert.equal(await clicks(), before + 1, `${gesture}: the next tap did not press the button`)
      })
    }

    // Defect 2: modal Popover tap on trigger (with and without onInteractOutside prevented).
    for (const modal of [true, false]) {
      for (const keep of modal ? [false, true] : [false]) {
        run(file, { modal, keep }, `${framework} Popover (modal=${modal}, keep=${keep}): tap on trigger toggles open and closed`, async ({ touch, popoverTrigger, openPopoverCount }) => {
          await touch(popoverTrigger)
          assert.equal(await openPopoverCount(), 1, "popover did not open")
          await touch(popoverTrigger)
          assert.equal(await openPopoverCount(), 0, "tap on trigger did not close popover")
          await touch(popoverTrigger)
          assert.equal(await openPopoverCount(), 1, "second tap on trigger did not reopen popover")
        })
      }
    }

    for (const [gesture, how] of [["tap", {}], ["long press", { held: 900 }]]) {
      run(file, { modal: true }, `${framework} modal Popover: ${gesture} behind closes it and presses nothing`, async ({ page, touch, clicks, behind, popoverTrigger, openPopoverCount }) => {
        await touch(popoverTrigger)
        assert.equal(await openPopoverCount(), 1, "popover did not open")
        const before = await clicks()
        await touch(behind, how)
        await page.waitForTimeout(500)
        assert.equal(await clicks(), before, `${gesture}: the button behind the popover was pressed`)
        assert.equal(await openPopoverCount(), 0, `${gesture}: the popover stayed open`)
        await touch(behind)
        assert.equal(await clicks(), before + 1, `${gesture}: the next tap did not press the button`)
      })
    }
  }

  for (const file of files) await (await browser.scene(file)).page.context().close()
  let next = 0
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < queue.length) await queue[next++]()
  }))
} finally {
  await browser.stop()
}
console.log(`${checks - failed} of ${checks} checks passed`)
process.exit(failed || !checks ? 1 : 0)
