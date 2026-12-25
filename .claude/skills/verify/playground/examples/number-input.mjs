// Plays apps/docs/test/number-input-scenarios.json in Chromium with a real mouse and touch. About 30s.
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { start } from "../browser.mjs"

const scenarios = JSON.parse(await readFile(new URL("../../../../../apps/docs/test/number-input-scenarios.json", import.meta.url), "utf8"))
const { scene, stop } = await start()
const files = ["number-input.tsx", "number-input.vue", "number-input.svelte"]

async function play(file, { name, button = "Increase", touch = false, props, steps }) {
  const { page, errors, shot } = await scene(file, touch ? { view: "phone", theme: "light" } : {})
  const target = page.getByRole("button", { name: button })
  const center = async label => {
    const box = await page.getByRole("button", { name: label }).boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  // The page clock stands still, but the browser needs a moment to notice a button that moved, went or was disabled.
  const settle = () => new Promise(resolve => setTimeout(resolve, 60))
  try {
    if (props) await page.evaluate(next => { window.set(next) }, props)
    const at = await center(button)
    const other = await center(button === "Increase" ? "Decrease" : "Increase")
    const session = touch && (await page.context().newCDPSession(page))
    const now = Date.now() + 60_000
    await page.clock.install({ time: now })
    await page.clock.pauseAt(now + 10_000)
    if (!touch) await page.mouse.move(at.x, at.y)
    let mouseButton
    const actions = {
      press: async (number = 0) => {
        mouseButton = ["left", "middle", "right"][number]
        if (touch) return session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] })
        await page.mouse.move(at.x, at.y)
        await page.mouse.down({ button: mouseButton })
      },
      release: () => (touch ? session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }) : page.mouse.up({ button: mouseButton })),
      wait: ms => page.clock.runFor(ms),
      leave: () => page.mouse.move(at.x + 200, at.y + 200),
      slide: () => page.mouse.move(other.x, other.y),
      return: () => page.mouse.move(at.x, at.y),
      cancel: () => target.dispatchEvent("pointercancel"),
      set: next => page.evaluate(next => { window.set(next) }, next),
      activate: () => target.evaluate(element => element.click()),
      expect: async (...values) => assert.deepEqual(await page.evaluate(() => window.calls), values),
    }
    for (const [step, ...args] of steps) {
      await actions[step](...args)
      if (step !== "expect") await settle()
    }
    assert.deepEqual(errors, [])
    return true
  } catch (error) {
    console.error(`${file}: ${name}: ${error.message}`)
    await shot(file)
    return false
  } finally {
    await page.context().close()
  }
}

try {
  // One at a time first: the server prepares each framework's packages on the first visit.
  for (const file of files) await (await scene(file)).page.context().close()
  const results = await Promise.all(files.map(async file => {
    let passed = 0
    for (const scenario of scenarios) if (await play(file, scenario)) passed++
    console.log(`${file}: ${passed} of ${scenarios.length} passed`)
    return passed
  }))
  process.exitCode = results.every(passed => passed === scenarios.length) ? 0 : 1
} finally {
  await stop()
}
