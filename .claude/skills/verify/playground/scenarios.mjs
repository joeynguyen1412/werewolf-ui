// Plays a component's scenarios in Chromium with a real pointer and keyboard. The unit suites play the same data through
// apps/docs/test/helpers/scenarios.ts. Steps and data format: ../interaction-scenarios.md
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { start } from "./browser.mjs"

// Matches apps/docs/test/helpers/angular-scenarios.ts.
const appRefuses = ({ props, steps }) => props?.cap !== undefined || steps.some(([action]) => action === "hold")
const MODEL_SILENT = "picking the picked option again reports it"
const angularPlays = scenario => !appRefuses(scenario) && scenario.name !== MODEL_SILENT

/** data is the URL of the scenario list and files are the playground scenes. Sets the exit code. */
export async function runScenarios({ data: url, files }) {
  const data = JSON.parse(await readFile(url, "utf8"))
  const browser = await start()
  try {
    // One at a time first: the server prepares each framework's packages on the first visit.
    for (const file of files) await (await browser.scene(file)).page.context().close()
    const results = await Promise.all(files.map(async file => {
      const scenarios = file.endsWith(".ts") ? data.scenarios.filter(angularPlays) : data.scenarios
      let passed = 0
      for (const scenario of scenarios) if (await play(browser, file, data, scenario)) passed++
      console.log(`${file}: ${passed} of ${scenarios.length} passed`)
      return passed === scenarios.length
    }))
    // Nothing to play is a failure too, such as a framework name with a typo.
    const played = files.length > 0 && data.scenarios.length > 0
    process.exitCode = played && results.every(Boolean) ? 0 : 1
  } finally {
    await browser.stop()
  }
}

async function play({ scene }, file, data, { name, on = data.target, touch = false, dir, props, steps }) {
  const { page, errors, shot } = await scene(file, { ...(touch && { view: "phone", theme: "light" }), props })
  const selector = target => data.targets[target] ?? target
  const find = target => page.locator(selector(target)).first()
  const center = async target => {
    const box = await find(target).boundingBox({ timeout: 2_000 })
    assert.ok(box, `${selector(target)} is not on screen`)
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const loading = new Set()
  page.on("request", request => loading.add(request))
  for (const end of ["requestfinished", "requestfailed"]) page.on(end, request => loading.delete(request))
  // The page clock stands still, but the browser needs a moment to notice a button that moved, went or was disabled.
  // The content of a Vue popover is a file of its own that loads the first time it opens, so that moment starts once
  // nothing loads any more.
  const settle = async () => {
    const giveUp = Date.now() + 5_000
    let busy
    do {
      busy = loading.size > 0
      await page.evaluate(() => window.__wwTick?.())
      await new Promise(resolve => setTimeout(resolve, 60))
    } while ((busy || loading.size > 0) && Date.now() < giveUp)
  }
  try {
    if (dir) await page.evaluate(dir => { document.documentElement.dir = dir }, dir)
    const session = await page.context().newCDPSession(page)
    const now = Date.now() + 60_000
    await page.clock.install({ time: now })
    await page.clock.pauseAt(now + 10_000)

    let pressed
    let at
    // Where the finger is now, which a second finger's touch has to repeat.
    let finger
    let mouseButton = "left"
    let pressedKeys = []
    let composing = false
    const touchEvent = (type, points, modifiers = 0) => session.send("Input.dispatchTouchEvent", { type, touchPoints: points, modifiers })
    const modifierKeys = ({ shiftKey, altKey, ctrlKey, metaKey } = {}) =>
      [[altKey, "Alt", 1], [ctrlKey, "Control", 2], [metaKey, "Meta", 4], [shiftKey, "Shift", 8]].filter(([held]) => held)
    const moveTo = async (point, options = {}) => {
      const keys = modifierKeys(options)
      finger = point
      if (touch) return touchEvent("touchMove", [point], keys.reduce((bits, [, , bit]) => bits + bit, 0))
      for (const [, key] of keys) await page.keyboard.down(key)
      await page.mouse.move(point.x, point.y)
      for (const [, key] of keys) await page.keyboard.up(key)
    }
    const caretToEnd = element => {
      // Some input types have no caret to set.
      try { element.setSelectionRange(element.value.length, element.value.length) } catch {}
    }
    const textField = async (target, prepare) => {
      await find(target).focus()
      await find(target).evaluate(prepare)
    }
    const compose = async (target, text) => {
      if (!composing) await textField(target, caretToEnd)
      composing = true
      await session.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length })
    }

    const actions = {
      press: async (...args) => {
        pressed = typeof args[0] === "string" ? args[0] : on
        const { button = 0, x = 0, y = 0, ...keys } = (typeof args[0] === "string" ? args[1] : args[0]) ?? {}
        mouseButton = ["left", "middle", "right"][button]
        const origin = await center(pressed)
        at = finger = { x: origin.x + x, y: origin.y + y }
        if (touch) return touchEvent("touchStart", [at])
        await moveTo(at, keys)
        pressedKeys = modifierKeys(keys)
        for (const [, key] of pressedKeys) await page.keyboard.down(key)
        await page.mouse.down({ button: mouseButton })
      },
      release: async () => {
        if (touch) return touchEvent("touchEnd", [])
        await page.mouse.up({ button: mouseButton })
        for (const [, key] of pressedKeys) await page.keyboard.up(key)
        pressedKeys = []
      },
      move: async to => {
        if (typeof to === "string") return moveTo(await center(to))
        const { x = 0, y = 0, ...keys } = to
        const origin = at ?? (await center(on))
        await moveTo({ x: origin.x + x, y: origin.y + y }, keys)
      },
      leave: () => moveTo({ x: at.x + 200, y: at.y + 200 }),
      return: () => moveTo(at),
      cancel: () =>
        find(pressed).evaluate((element, pointerType) => {
          element.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: window.lastPointerId, pointerType }))
        }, touch ? "touch" : "mouse"),
      tap: async target => {
        assert.ok(touch, "tap needs a touch scenario")
        const points = [{ ...finger, id: 0 }, { ...(await center(target)), id: 1 }]
        await touchEvent("touchStart", points)
        // A touchEnd that names a point lifts that one only.
        await touchEvent("touchEnd", [points[1]])
      },
      activate: (target = on) => find(target).evaluate(element => element.click()),
      focus: (target = on) => find(target).focus(),
      blur: () => page.evaluate(() => document.activeElement?.blur()),
      key: (key, { shiftKey, altKey, ctrlKey, metaKey } = {}) =>
        page.keyboard.press([ctrlKey && "Control", metaKey && "Meta", altKey && "Alt", shiftKey && "Shift", key].filter(Boolean).join("+")),
      type: async (target, text) => {
        await textField(target, caretToEnd)
        await page.keyboard.type(text)
      },
      fill: async (target, text) => {
        await textField(target, element => element.select())
        if (text) await page.keyboard.insertText(text)
        // Clears like fill does in the unit suites, with an input event and no key.
        else await page.evaluate(() => document.execCommand("delete"))
      },
      keys: text => page.keyboard.type(text),
      compose,
      commit: async (target, text) => {
        await compose(target, text)
        composing = false
        await session.send("Input.insertText", { text })
      },
      wait: ms => page.clock.runFor(ms),
      set: next => page.evaluate(next => { window.set(next) }, next),
      hold: () => page.evaluate(() => { window.scenarioApp.hold() }),
      accept: () => page.evaluate(() => { window.scenarioApp.accept() }),
    }
    const calls = prop => page.evaluate(prop => window.scenarioApp.calls[prop] ?? [], prop)
    const checks = {
      expect: async (...values) => assert.deepEqual(await calls("value"), values),
      called: async (prop, ...values) => assert.deepEqual(await calls(prop), values),
      shows: async (target, ...values) =>
        assert.deepEqual(
          await page.locator(selector(target)).evaluateAll(elements => elements.map(element => (element.matches("input, textarea") ? element.value : element.textContent.trim()))),
          values,
        ),
      focused: async target => assert.ok(await find(target).evaluate(element => element === document.activeElement, null, { timeout: 2_000 }), `${selector(target)} has no focus`),
      selected: async (target, text) => assert.equal(await find(target).evaluate(element => element.value.slice(element.selectionStart, element.selectionEnd)), text),
      attr: async (target, attribute, value) => assert.equal(await find(target).getAttribute(attribute, { timeout: 2_000 }), value),
      refers: async (target, attribute, text) =>
        assert.equal(
          await find(target).evaluate((element, attribute) => {
            const ids = element.getAttribute(attribute)
            return ids === null ? null : ids.split(" ").map(id => document.getElementById(id)?.textContent.trim()).join(" ")
          }, attribute, { timeout: 2_000 }),
          text,
        ),
    }
    for (const [step, ...args] of steps) {
      const run = Object.hasOwn(actions, step) ? actions[step] : Object.hasOwn(checks, step) ? checks[step] : null
      assert.ok(run, `Unknown step ${step}`)
      try {
        await run(...args)
      } catch (error) {
        throw new Error(`${JSON.stringify([step, ...args])}: ${error.message}`, { cause: error })
      }
      if (Object.hasOwn(actions, step)) await settle()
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
