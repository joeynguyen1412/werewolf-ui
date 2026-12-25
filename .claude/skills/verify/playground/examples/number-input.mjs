import assert from "node:assert/strict"
import { start } from "../browser.mjs"

const { scene, stop } = await start()
try {
  for (const file of ["number-input.tsx", "number-input.vue", "number-input.svelte"]) {
    try {
      const { page, errors, shot } = await scene(file)
      const up = page.getByRole("button", { name: "Increase" })
      const down = page.getByRole("button", { name: "Decrease" })
      const value = () => page.getByRole("spinbutton").getAttribute("aria-valuenow")
      await up.click()
      assert.equal(await value(), "1")
      await down.hover()
      const startTime = Date.now() + 60_000
      await page.clock.install({ time: new Date(startTime) })
      await page.clock.pauseAt(new Date(startTime + 10_000))
      await page.mouse.down()
      const trace = []
      for (const delta of [449, 1, 100]) {
        await page.clock.runFor(delta)
        trace.push(await value())
      }
      await page.mouse.up()
      await page.clock.runFor(300)
      trace.push(await value())
      console.log(file, trace)
      assert.deepEqual(trace, ["1", "0", "-1", "-1"])
      await page.mouse.down()
      await page.clock.runFor(450)
      await down.dispatchEvent("pointercancel")
      await page.mouse.move(0, 0)
      await page.mouse.up()
      await page.clock.runFor(500)
      assert.equal(await value(), "-2")
      await up.focus()
      await page.keyboard.press("Space")
      console.log(file, "after cancellation and Space", await value())
      assert.equal(await value(), "-1")
      await up.dispatchEvent("pointerdown")
      await page.clock.runFor(950)
      assert.equal(await value(), "3")
      await up.dispatchEvent("pointerup")
      await page.clock.resume()
      await shot(file)
      assert.deepEqual(errors, [])

      const phone = await scene(file, { view: "phone", theme: "light" })
      const increase = phone.page.getByRole("button", { name: "Increase" })
      const input = phone.page.getByRole("spinbutton")
      await increase.tap()
      assert.equal(await input.getAttribute("aria-valuenow"), "1")
      const box = await increase.boundingBox()
      const session = await phone.page.context().newCDPSession(phone.page)
      await phone.page.clock.install({ time: new Date(startTime) })
      await phone.page.clock.pauseAt(new Date(startTime + 10_000))
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
      })
      await phone.page.clock.runFor(450)
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
      await phone.page.clock.runFor(500)
      assert.equal(await input.getAttribute("aria-valuenow"), "2")
      await phone.page.clock.resume()
      await phone.shot(file)
      assert.deepEqual(phone.errors, [])
    } catch (error) {
      console.error(file, error)
      process.exitCode = 1
    }
  }
} finally {
  await stop()
}
