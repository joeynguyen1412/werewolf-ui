// Plays apps/docs/test/sheet-scenarios.json in Chromium and tests real-browser Sheet interactions
// (swipe thresholds, velocity, scroll-vs-swipe handoff, text selection, focus trap, scroll lock, nested Escape, presence).
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/sheet-scenarios.json", import.meta.url),
  files: ["sheet.tsx", "sheet.vue", "sheet.svelte"],
})

const files = ["sheet.tsx", "sheet.vue", "sheet.svelte"]
const browser = await start()
let failed = 0

async function check(file, name, options, run) {
  const { page, errors, shot } = await browser.scene(file, options)
  page.setDefaultTimeout(5_000)
  try {
    await run(page)
    assert.deepEqual(errors, [])
    console.log(`${file}: ${name}: ok`)
  } catch (error) {
    failed++
    console.error(`${file}: ${name}: ${why(error)}`)
    await shot(`${file}-${name.replace(/[^a-z0-9]+/gi, "-")}`)
  } finally {
    await page.context().close()
  }
}

const drag = async (page, box, dy, { touch = false, slow = false, cancel = false } = {}) => {
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
    if (slow) await page.waitForTimeout(320)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + dy * 0.5 }] })
    if (slow) await page.waitForTimeout(320)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + dy }] })
    if (slow) await page.waitForTimeout(100)
    await cdp.send("Input.dispatchTouchEvent", { type: cancel ? "touchCancel" : "touchEnd", touchPoints: [] })
    await cdp.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    if (slow) await page.waitForTimeout(320)
    await page.mouse.move(x, y + dy * 0.5)
    if (slow) await page.waitForTimeout(320)
    await page.mouse.move(x, y + dy)
    if (slow) await page.waitForTimeout(100)
    if (cancel) {
      await page.evaluate(() => {
        const panel = document.querySelector('[data-slot="sheet-content"]')
        panel?.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: window.lastPointerId, pointerType: "mouse" }))
      })
    } else {
      await page.mouse.up()
    }
  }
  await page.waitForTimeout(150)
}

try {
  for (const file of files) {
    for (const touch of [false, true]) {
      const mode = touch ? "touch" : "mouse"
      const view = touch ? "phone" : "desktop"

      await check(file, `drawer.threshold & drawer.backdrop: short slow ${mode} pull settles and restores scrim`, { view, props: { open: true, side: "bottom" } }, async page => {
        await page.waitForTimeout(700)
        const handle = await page.locator('[data-slot="sheet-handle-row"]').boundingBox()
        await drag(page, handle, 40, { touch, slow: true })
        await page.waitForTimeout(700)
        assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
        const panel = page.locator('[data-slot="sheet-content"]')
        const overlay = page.locator('[data-slot="sheet-overlay"]')
        assert.equal(await panel.evaluate(el => el.style.translate), "")
        assert.equal(await overlay.evaluate(el => el.style.opacity), "")
      })

      await check(file, `drawer.threshold: short fast ${mode} flick dismisses bottom sheet`, { view, props: { open: true, side: "bottom" } }, async page => {
        await page.waitForTimeout(700)
        const handle = await page.locator('[data-slot="sheet-handle-row"]').boundingBox()
        await drag(page, handle, 45, { touch, slow: false })
        await page.waitForTimeout(750)
        assert.equal(await page.locator('[data-slot="sheet-content"]').count(), 0)
      })
    }

    await check(file, "drawer.snap: fast downward flick from expanded stops at resting before dismissal", { view: "phone", props: { open: true, side: "bottom", size: "lg", tall: true } }, async page => {
      await page.waitForTimeout(700)
      await page.locator('[data-slot="sheet-handle"]').click()
      await page.waitForTimeout(700)
      assert.equal(await page.locator('[data-slot="sheet-content"]').getAttribute("data-detent"), "expanded")
      const handle = await page.locator('[data-slot="sheet-handle-row"]').boundingBox()
      await drag(page, handle, 110, { touch: true, slow: false })
      await page.waitForTimeout(700)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1, "fast flick from expanded dismissed instead of stopping at resting")
      assert.equal(await page.locator('[data-slot="sheet-content"]').getAttribute("data-detent"), "resting")
    })

    await check(file, "drawer.scroll: scroll-vs-swipe handoff on wheel and touch", { view: "phone", props: { open: true, side: "bottom", size: "sm", tall: true } }, async page => {
      await page.waitForTimeout(700)
      const body = page.locator('[data-slot="sheet-body"]')
      const box = await body.boundingBox()
      // Wheel down at resting expands first.
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(700)
      assert.equal(await page.locator('[data-slot="sheet-content"]').getAttribute("data-detent"), "expanded")
      // Wheel down while expanded scrolls body without dismissing.
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(200)
      const afterWheel = await body.evaluate(el => el.scrollTop)
      assert.ok(afterWheel > 0, `expected body scrollTop > 0, got ${afterWheel}`)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
      // Touch drag downward from scrolled-down body must scroll body back, not move/dismiss sheet.
      const expandedBox = await body.boundingBox()
      await drag(page, expandedBox, 120, { touch: true, slow: true })
      await page.waitForTimeout(200)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
      assert.equal(await page.locator('[data-slot="sheet-content"]').getAttribute("data-detent"), "expanded")
    })

    await check(file, "drawer.text: dragging across selectable text does not move or dismiss sheet", { props: { open: true, side: "bottom" } }, async page => {
      await page.waitForTimeout(700)
      const p = await page.locator("#selectable-text").boundingBox()
      await page.mouse.move(p.x + 4, p.y + p.height / 2)
      await page.mouse.down()
      await page.mouse.move(p.x + 120, p.y + p.height / 2 + 20, { steps: 5 })
      assert.equal(await page.locator('[data-slot="sheet-content"]').getAttribute("data-swipe"), null)
      await page.mouse.up()
      await page.waitForTimeout(200)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
    })

    await check(file, "dialog.cycle & dialog.dismiss: focus trap wraps both ways and Escape returns focus to trigger", { props: { open: false, side: "right" } }, async page => {
      const trigger = page.locator("#sheet-trigger")
      await trigger.focus()
      await trigger.click()
      await page.waitForTimeout(500)
      await page.locator('[data-slot="sheet-close-button"]').focus()
      await page.keyboard.press("Tab")
      assert.equal(await page.evaluate(() => document.activeElement?.id), "sheet-input")
      await page.keyboard.press("Shift+Tab")
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-slot")), "sheet-close-button")
      await page.keyboard.press("Escape")
      await page.waitForTimeout(500)
      assert.equal(await page.locator('[data-slot="sheet-content"]').count(), 0)
      assert.equal(await page.evaluate(() => document.activeElement?.id), "sheet-trigger")
    })

    await check(file, "scroll-lock.ownership & dialog.locks: external lock survives and nested Dialog keeps lock until Sheet closes", { props: { open: false, side: "right", nested: true, pageTall: true } }, async page => {
      // External lock survives.
      await page.evaluate(() => { document.body.style.overflow = "hidden" })
      await page.locator("#sheet-trigger").click()
      await page.waitForTimeout(500)
      await page.keyboard.press("Escape")
      await page.waitForTimeout(500)
      assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden")

      // Release external lock, open Sheet + nested Dialog, close Dialog -> page stays locked until Sheet closes.
      await page.evaluate(() => { document.body.style.overflow = "" })
      await page.locator("#sheet-trigger").click()
      await page.waitForTimeout(500)
      await page.locator("#nested-trigger").click()
      await page.waitForTimeout(500)
      await page.keyboard.press("Escape")
      await page.waitForTimeout(500)
      assert.equal(await page.locator('[data-slot="dialog-content"]').count(), 0)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
      await page.mouse.move(10, 10)
      await page.mouse.wheel(0, 300)
      await page.waitForTimeout(100)
      assert.equal(await page.evaluate(() => window.scrollY), 0, "page scrolled while Sheet was still open after nested Dialog closed")
      await page.keyboard.press("Escape")
      await page.waitForTimeout(500)
      await page.mouse.wheel(0, 300)
      await page.waitForTimeout(100)
      assert.ok(await page.evaluate(() => window.scrollY > 0), "page did not unlock after Sheet closed")
    })

    await check(file, "scroll-lock.root: root html scrolling stops even with existing body overflow=hidden", { props: { open: false, side: "right", pageTall: true } }, async page => {
      await page.evaluate(() => {
        document.documentElement.style.height = "100%"
        document.documentElement.style.overflowY = "auto"
        document.body.style.overflow = "hidden"
      })
      await page.mouse.move(10, 10)
      await page.mouse.wheel(0, 100)
      await page.waitForTimeout(100)
      const before = await page.evaluate(() => document.documentElement.scrollTop)
      assert.ok(before > 0, "html root did not scroll before Sheet opened")

      await page.evaluate(() => document.getElementById("sheet-trigger")?.click())
      await page.waitForTimeout(500)
      await page.mouse.move(10, 10)
      await page.mouse.wheel(0, 300)
      await page.waitForTimeout(100)
      assert.equal(await page.evaluate(() => document.documentElement.scrollTop), before, "html root scrolled while Sheet was open")
    })

    await check(file, "dialog.nest: Escape closes nested Dialog and returns focus inside Sheet before closing Sheet", { props: { open: false, side: "right", nested: true } }, async page => {
      const trigger = page.locator("#sheet-trigger")
      await trigger.click()
      await page.waitForTimeout(500)
      await page.locator("#nested-trigger").click()
      await page.waitForTimeout(500)
      await page.keyboard.press("Escape")
      await page.waitForTimeout(500)
      assert.equal(await page.locator('[data-slot="dialog-content"]').count(), 0)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
      assert.equal(await page.evaluate(() => document.activeElement?.id), "nested-trigger")
      await page.keyboard.press("Escape")
      await page.waitForTimeout(500)
      assert.equal(await page.locator('[data-slot="sheet-content"]').count(), 0)
      assert.equal(await page.evaluate(() => document.activeElement?.id), "sheet-trigger")
    })

    await check(file, "presence.reopen: closing and rapidly reopening keeps Sheet open and mounted", { props: { open: true, side: "bottom" } }, async page => {
      await page.waitForTimeout(700)
      await page.evaluate(() => window.set({ open: false }))
      await page.waitForTimeout(100)
      await page.evaluate(() => window.set({ open: true }))
      await page.waitForTimeout(750)
      assert.equal(await page.locator('[data-slot="sheet-content"][data-state="open"]').count(), 1)
    })
  }
} finally {
  await browser.stop()
}

if (failed || process.exitCode) process.exitCode = 1
