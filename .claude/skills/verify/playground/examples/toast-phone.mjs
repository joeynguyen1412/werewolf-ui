// A toast over a bar at the bottom of a phone: what can still be pressed, and when the toast leaves. jsdom has no
// layout, so neither can be asked there.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const { scene, stop } = await start()
let failed = false

const open = page => page.locator('[data-slot="toast"][data-state="open"]')

async function show(page, count = 1) {
  const before = await open(page).count()
  for (let at = 0; at < count; at++) await page.getByRole("button", { name: "Show toast" }).dispatchEvent("click")
  await open(page).nth(before + count - 1).waitFor()
  // The rise in is a real transition, which the frozen clock does not move.
  await page.waitForTimeout(350)
}

/** How many toasts are still open once more than one duration has passed. */
async function left(page, ms = 5500) {
  await page.clock.runFor(ms)
  return open(page).count()
}

const inToast = (page, x, y) => page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest('[data-slot="toast"]')), [x, y])

const CHECKS = {
  async "only the toast itself takes presses"({ page }) {
    await show(page)
    const blocked = await page.evaluate(() => {
      const list = document.querySelector('[data-slot="toast-viewport"]')
      const points = []
      for (let y = 2; y < innerHeight; y += 4) {
        for (let x = 2; x < innerWidth; x += 4) {
          const hit = document.elementFromPoint(x, y)
          if (hit && list.parentElement.contains(hit) && !hit.closest('[data-slot="toast"]')) points.push([x, y])
        }
      }
      return points.length
    })
    assert.equal(blocked, 0, "points taken by the toast list outside a toast")
    const bar = await page.getByRole("button", { name: "Bottom bar" }).boundingBox()
    await page.mouse.click(20, bar.y + bar.height / 2)
    assert.equal(await page.getByTestId("pressed").textContent(), "nav")
  },
  async "a pointer resting beside the toast does not hold it"({ page }) {
    await show(page)
    const box = await open(page).boundingBox()
    await page.mouse.move(20, box.y + box.height + 20)
    await page.mouse.move(24, box.y + box.height + 20)
    assert.equal(await left(page), 0)
  },
  async "a pointer on the toast holds it, and leaving lets it go"({ page }) {
    await show(page)
    const box = await open(page).boundingBox()
    await page.mouse.move(box.x + 30, box.y + box.height / 2)
    await page.mouse.move(box.x + 32, box.y + box.height / 2)
    assert.equal(await left(page, 20_000), 1)
    await page.mouse.move(20, 20)
    assert.equal(await left(page), 0)
  },
  async "a tap on the toast does not hold it"({ page }) {
    await show(page)
    const box = await open(page).boundingBox()
    await page.touchscreen.tap(box.x + 30, box.y + box.height / 2)
    assert.equal(await left(page), 0)
  },
  async "the next toast still leaves after Dismiss was pressed"({ page }) {
    await show(page)
    await page.locator('[data-slot="toast-close"]').tap()
    await page.clock.runFor(1500)
    assert.equal(await open(page).count(), 0, "Dismiss closes it")
    await show(page)
    assert.equal(await left(page), 0)
  },
  async "the next toast still leaves after Undo was clicked and the pointer moved away"({ page }) {
    await show(page)
    await page.getByRole("button", { name: "Undo" }).click()
    await page.mouse.move(20, 20)
    await page.clock.runFor(1500)
    assert.equal(await open(page).count(), 0, "Undo closes it")
    await show(page)
    assert.equal(await left(page), 0)
  },
  async "keyboard focus holds the toast until it leaves"({ page }) {
    await show(page)
    await page.keyboard.press("F8")
    assert.equal(await left(page, 20_000), 1, "focus on the list")
    await page.keyboard.press("Tab")
    assert.equal(await left(page, 20_000), 1, "focus on the toast")
    await page.getByRole("button", { name: "Show toast" }).focus()
    assert.equal(await left(page), 0)
  },
  async "F8 holds the toast also when a press had left focus on the list"({ page }) {
    await show(page)
    await page.locator('[data-slot="toast-close"]').click()
    await page.mouse.move(20, 20)
    await page.clock.runFor(1500)
    await show(page)
    await page.keyboard.press("F8")
    assert.equal(await left(page, 20_000), 1)
  },
  async "a lost window focus holds a top page"({ page }) {
    await show(page)
    await page.evaluate(() => window.dispatchEvent(new Event("blur")))
    assert.equal(await left(page, 20_000), 1)
    await page.evaluate(() => window.dispatchEvent(new Event("focus")))
    assert.equal(await left(page), 0)
  },
  async "a swipe to the edge dismisses it"({ page }) {
    await show(page)
    const box = await open(page).boundingBox()
    await page.mouse.move(box.x + 40, box.y + 10)
    await page.mouse.down()
    for (let step = 1; step <= 8; step++) await page.mouse.move(box.x + 40, box.y + 10 + step * 12)
    await page.mouse.up()
    assert.equal(await open(page).count(), 0)
  },
  async "the stack stays spread while the pointer crosses its gaps"({ page }) {
    await show(page, 3)
    const list = page.locator('[data-slot="toast-viewport"]')
    const front = await open(page).last().boundingBox()
    const x = front.x + 30
    await page.mouse.move(x, front.y + front.height / 2)
    await page.mouse.move(x + 2, front.y + front.height / 2)
    await page.waitForTimeout(450)
    assert.equal(await list.getAttribute("data-expanded"), "true")
    const oldest = await open(page).first().boundingBox()
    assert.ok(oldest.y + oldest.height < front.y, "the toasts sit one above the other")
    for (let y = front.y + front.height / 2; y > oldest.y + 4; y -= 2) {
      await page.mouse.move(x, y)
      assert.equal(await inToast(page, x, y), true, `a gap at y ${Math.round(y)} lets the pointer out`)
      assert.equal(await list.getAttribute("data-expanded"), "true")
    }
    assert.equal(await left(page, 20_000), 3)
    await page.mouse.move(20, 20)
    assert.equal(await left(page), 0)
  },
}

try {
  for (const file of ["toast-phone.tsx", "toast-phone.vue", "toast-phone.svelte"]) {
    for (const [name, check] of Object.entries(CHECKS)) {
      const session = await scene(file, { view: "phone" })
      try {
        await session.page.setViewportSize({ width: 393, height: 852 })
        await session.page.clock.install()
        await check(session)
        assert.deepEqual(session.errors, [])
        console.log(`${file}: ${name}: ok`)
      } catch (error) {
        failed = true
        console.error(`${file}: ${name}: ${why(error)}`)
        await session.shot(`${file}-failed`)
      }
      await session.page.context().close()
    }
  }
} finally {
  await stop()
}
process.exitCode = failed ? 1 : 0
