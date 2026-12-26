// What a focused Combobox does that only a real browser shows: where a press leaves the caret, a drag over the text, a
// label, the app's own focus(), a composition right after focus, a long list whose highlight moves, and what the keys do
// after a pick by keyboard. About 20s. `node combobox-focus.mjs vue` runs one framework.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const long = Array.from({ length: 200 }, (_, i) => ({ value: `i${i}`, label: `Item ${i}` }))
const browser = await start()
let failed = 0
try {
  const only = process.argv[2]
  const files = ["combobox.tsx", "combobox.vue", "combobox.svelte"].filter(file => !only || file.endsWith(only === "react" ? "tsx" : only))
  assert.ok(files.length, `No framework "${only}"`)
  for (const file of files) {
    const check = async (name, props, run) => {
      const { page, errors } = await browser.scene(file, { props })
      const field = page.getByRole("combobox", { name: "Fruit" })
      const selected = () => field.evaluate(element => element.value.slice(element.selectionStart, element.selectionEnd))
      const settle = () => page.waitForTimeout(300)
      // A point over the field's text, this many pixels from where the text starts.
      const at = async x => {
        const box = await field.boundingBox()
        return [box.x + x, box.y + box.height / 2]
      }
      try {
        await run({ page, field, selected, settle, at })
        assert.deepEqual(errors, [])
        console.log(`${file}: ${name}: ok`)
      } catch (error) {
        failed++
        console.log(`${file}: ${name}: ${why(error)}`)
      } finally {
        await page.context().close()
      }
    }
    const cherry = { defaultValue: "cherry" }

    await check("a press in the focused field places the caret", cherry, async ({ page, selected, settle, at }) => {
      await page.mouse.click(...(await at(10)))
      await settle()
      assert.equal(await selected(), "Cherry")
      await page.mouse.click(...(await at(20)))
      await settle()
      assert.equal(await selected(), "")
    })

    for (const [name, before] of [["a drag over part of the text keeps the selection", false], ["so does a drag after the text was selected and left", true]]) {
      await check(name, cherry, async ({ page, field, selected, settle, at }) => {
        if (before) {
          await field.focus()
          await page.locator("#next").focus()
          await settle()
        }
        await page.mouse.move(...(await at(1)))
        await page.mouse.down()
        await page.mouse.move(...(await at(22)), { steps: 5 })
        await page.mouse.up()
        await settle()
        const text = await selected()
        assert.ok(text && text.length < 6 && "Cherry".startsWith(text), `selected "${text}"`)
      })
    }

    await check("a click then typing replaces the text", cherry, async ({ page, field, settle, at }) => {
      await page.mouse.click(...(await at(20)))
      await settle()
      await page.keyboard.type("li")
      await settle()
      assert.equal(await field.inputValue(), "li")
      assert.equal(await page.getByRole("option").count(), 1)
    })

    await check("a label selects the text", cherry, async ({ page, field, selected, settle }) => {
      await field.evaluate(element => {
        element.id = "fruit"
        const label = document.body.appendChild(document.createElement("label"))
        label.htmlFor = "fruit"
        label.textContent = "Pick one"
      })
      await page.getByText("Pick one").click()
      await settle()
      assert.equal(await selected(), "Cherry")
    })

    await check("a composition right after focus replaces the text", cherry, async ({ page, field, settle, at }) => {
      const session = await page.context().newCDPSession(page)
      await page.mouse.click(...(await at(20)))
      await session.send("Input.imeSetComposition", { text: "l", selectionStart: 1, selectionEnd: 1 })
      await session.send("Input.imeSetComposition", { text: "li", selectionStart: 2, selectionEnd: 2 })
      await session.send("Input.insertText", { text: "li" })
      await settle()
      assert.equal(await field.inputValue(), "li")
    })

    await check("the app's focus() selects without scrolling the page or opening the list", cherry, async ({ page, field, selected, settle }) => {
      await page.evaluate(() => document.body.prepend(Object.assign(document.createElement("div"), { style: "height: 2000px" })))
      await page.evaluate(() => window.scrollTo(0, 0))
      await field.evaluate(element => element.focus({ preventScroll: true }))
      await settle()
      assert.equal(await selected(), "Cherry")
      assert.equal(await page.evaluate(() => window.scrollY), 0)
      assert.equal(await field.getAttribute("aria-expanded"), "false")
    })

    // Chromium's select() takes focus, which jsdom's does not.
    await check("focus the app moves away in its own handler is not taken back", cherry, async ({ page, field, settle }) => {
      await field.evaluate(element => element.addEventListener("focusin", () => document.getElementById("next").focus()))
      await field.evaluate(element => element.focus())
      await settle()
      assert.equal(await page.evaluate(() => document.activeElement.id), "next")
    })

    // Picks Cherry by keyboard: the field keeps focus with the picked text selected.
    const pickCherry = async ({ page, field, settle }) => {
      await field.focus()
      await page.keyboard.type("che")
      await settle()
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await field.getAttribute("aria-expanded"), "false")
    }
    const after = [
      ["ArrowRight keeps the text and typing adds to it", async ({ page }) => { await page.keyboard.press("ArrowRight"); await page.keyboard.type("x") }, "Cherryx"],
      ["ArrowLeft puts the caret at the start", async ({ page }) => { await page.keyboard.press("ArrowLeft"); await page.keyboard.type("x") }, "xCherry"],
      ["Backspace empties the field", async ({ page }) => { await page.keyboard.press("Backspace") }, ""],
      ["Escape leaves the text, and typing still replaces it", async ({ page }) => { await page.keyboard.press("Escape"); await page.keyboard.type("li") }, "li"],
      ["a composition replaces the text", async ({ page }) => {
        const session = await page.context().newCDPSession(page)
        await session.send("Input.imeSetComposition", { text: "l", selectionStart: 1, selectionEnd: 1 })
        await session.send("Input.imeSetComposition", { text: "li", selectionStart: 2, selectionEnd: 2 })
        await session.send("Input.insertText", { text: "li" })
      }, "li"],
    ]
    for (const [name, run, value] of after) {
      await check(`after a pick by keyboard, ${name}`, {}, async context => {
        await pickCherry(context)
        assert.equal(await context.selected(), "Cherry")
        await run(context)
        await context.settle()
        assert.equal(await context.field.inputValue(), value)
      })
    }

    await check("after a pick by keyboard, a click places the caret", {}, async context => {
      const { page, selected, settle, at } = context
      await pickCherry(context)
      await page.mouse.click(...(await at(20)))
      await settle()
      assert.equal(await selected(), "")
      await page.keyboard.press("Escape")
      await page.keyboard.type("x")
      await settle()
      assert.match(await context.field.inputValue(), /^C.*x.*y$/)
    })

    await check("after a pick by keyboard, Tab moves on", {}, async context => {
      await pickCherry(context)
      await context.page.keyboard.press("Tab")
      assert.equal(await context.page.evaluate(() => document.activeElement.id), "next")
    })

    // Chromium's select() takes focus, so a pick must not take it back from an app that moves on.
    await check("focus the app moves away on a pick is not taken back", {}, async ({ page, field, settle }) => {
      await field.focus()
      await page.keyboard.type("che")
      await settle()
      await page.evaluate(() => {
        const { change } = window.scenarioApp
        window.scenarioApp.change = (prop, value) => {
          if (prop === "value") document.getElementById("next").focus()
          change(prop, value)
        }
      })
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await page.evaluate(() => document.activeElement.id), "next")
    })

    await check("a highlight that moves to the first match shows it, and the page stays", { items: long }, async ({ page, field, settle }) => {
      await field.focus()
      await page.keyboard.press("ArrowUp")
      await settle()
      await page.keyboard.press("ArrowUp")
      await settle()
      const list = page.getByRole("listbox")
      assert.ok(await list.evaluate(element => element.scrollTop > 0), "the list did not scroll to the last option")
      const before = await page.evaluate(() => window.scrollY)
      await page.evaluate(items => window.set({ items }), long.filter(item => item.value !== "i198"))
      await settle()
      assert.equal(await list.evaluate(element => element.scrollTop), 0)
      assert.equal(await page.evaluate(() => window.scrollY), before)
      assert.equal((await page.locator("[data-highlighted]").textContent()).trim(), "Item 0")
    })
  }
} finally {
  await browser.stop()
}
process.exitCode = failed ? 1 : 0
