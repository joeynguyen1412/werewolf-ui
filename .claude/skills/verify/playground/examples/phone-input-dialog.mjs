// Escape with a PhoneInput's country list open in a Dialog, Sheet or AlertDialog: the first closes only the list and
// puts focus back on its trigger, the next closes the layer. Also searching and picking a country in the layer, that
// nothing clips the list, and that it looks and sits there as it does on the page. jsdom shows none of this.
// `node phone-input-dialog.mjs vue` runs one framework. About 30s.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const only = process.argv[2]
const files = ["tsx", "vue", "svelte"].filter(kind => !only || only === kind || (only === "react" && kind === "tsx")).map(kind => `phone-input-dialog.${kind}`)
assert.ok(files.length, `No framework "${only}"`)
const browser = await start()
let failed = 0
try {
  for (const file of files) {
    for (const layer of ["Dialog", "Sheet", "AlertDialog"]) {
      for (const opened of ["by keyboard", "by a press", "while an app handles Escape"]) {
        const { page } = await browser.scene(file, { props: { layer } })
        const dialog = page.getByRole(layer === "AlertDialog" ? "alertdialog" : "dialog")
        const trigger = page.getByRole("button", { name: /^Country code/ })
        const list = page.locator('[data-slot="phone-input-content"][data-state="open"]')
        const state = async () => {
          await page.waitForTimeout(400)
          return { dialogs: await dialog.count(), lists: await list.count(), onTrigger: (await trigger.count()) > 0 && (await trigger.evaluate(element => element === document.activeElement)) }
        }
        try {
          // The layer scales in.
          await page.waitForTimeout(600)
          // A handler of the app for the whole page, which takes Escape for a panel of its own until released.
          if (opened === "while an app handles Escape") await page.evaluate(() => window.addEventListener("keydown", event => event.key === "Escape" && !window.released && event.preventDefault(), true))
          if (opened === "by a press") await trigger.click()
          else {
            await trigger.focus()
            await page.keyboard.press("Enter")
          }
          assert.equal((await state()).lists, 1, "the list did not open")
          if (opened === "while an app handles Escape") {
            await page.keyboard.press("Escape")
            const kept = await state()
            assert.deepEqual([kept.dialogs, kept.lists], [1, 1], "an Escape the app took")
            await page.evaluate(() => { window.released = true })
          }
          await page.keyboard.press("Escape")
          assert.deepEqual(await state(), { dialogs: 1, lists: 0, onTrigger: true }, "the first Escape")
          await page.keyboard.press("Escape")
          assert.equal((await state()).dialogs, 0, "the second Escape")
          console.log(`${file}: ${layer}, ${opened}: ok`)
        } catch (error) {
          failed++
          console.log(`${file}: ${layer}, ${opened}: ${why(error)}`)
        }
        await page.context().close()
      }
    }
    // The list has to take the search and the picks while the layer traps focus and blocks the page under it.
    for (const layer of ["Dialog", "Sheet", "AlertDialog"]) {
      for (const view of ["desktop", "phone"]) {
        const { page } = await browser.scene(file, { view, props: { layer } })
        const dialog = page.getByRole(layer === "AlertDialog" ? "alertdialog" : "dialog")
        const search = page.getByRole("combobox", { name: "Search countries" })
        const code = page.locator('[data-slot="phone-input-dial-code"]')
        const open = async () => {
          await page.getByRole("button", { name: /^Country code/ }).click()
          await page.waitForTimeout(600)
        }
        try {
          await page.waitForTimeout(600)
          await open()
          assert.equal(await search.evaluate(element => element === document.activeElement), true, "the search did not get focus")
          {
            const clipped = await page.locator('[data-slot="phone-input-content"]').evaluate(list => {
              const box = list.getBoundingClientRect()
              return !list.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 8))
            })
            assert.equal(clipped, false, "the bottom of the list is covered or clipped")
            const before = await page.locator('[data-slot="phone-input-content"] [role="listbox"]').evaluate(element => element.scrollTop)
            await page.locator('[data-slot="phone-input-content"] [role="listbox"]').hover()
            await page.mouse.wheel(0, 200)
            await page.waitForTimeout(400)
            if (view === "desktop") assert.ok(await page.locator('[data-slot="phone-input-content"] [role="listbox"]').evaluate(element => element.scrollTop) > before, "the wheel did not scroll the list")
          }
          await page.keyboard.type("viet")
          assert.equal(await page.getByRole("option").count(), 1, "typing did not filter")
          const vietnam = page.getByRole("option", { name: /Vietnam/ })
          if (view === "phone") await vietnam.tap()
          else await vietnam.click()
          await page.waitForTimeout(400)
          assert.equal(await code.textContent(), "+84", "a press did not pick")
          assert.equal(await dialog.count(), 1, "the pick closed the layer")
          await open()
          await page.keyboard.type("japan")
          await page.keyboard.press("Enter")
          await page.waitForTimeout(400)
          assert.equal(await code.textContent(), "+81", "Enter did not pick")
          assert.equal(await page.locator('[data-slot="phone-input-input"]').evaluate(element => element === document.activeElement), true, "focus after a pick")
          await open()
          await page.keyboard.press("Tab")
          await page.waitForTimeout(400)
          assert.equal(await page.locator('[data-slot="phone-input-content"][data-state="open"]').count(), 0, "Tab left the list open")
          assert.equal(await dialog.evaluate(element => element.contains(document.activeElement)), true, "Tab took focus out of the layer")
          await open()
          // A press on the layer itself, outside the list, closes only the list.
          await page.getByRole("heading", { name: "Call me" }).click()
          await page.waitForTimeout(400)
          assert.deepEqual([await dialog.count(), await page.locator('[data-slot="phone-input-content"][data-state="open"]').count()], [1, 0], "a press on the layer")
          console.log(`${file}: ${layer}, ${view}, search and pick: ok`)
        } catch (error) {
          failed++
          console.log(`${file}: ${layer}, ${view}, search and pick: ${why(error).split("\n")[0]}`)
        }
        await page.context().close()
      }
    }
    // The list in a layer has the style and size it has on the page, and the same place next to the field.
    for (const view of ["desktop", "phone"]) {
      const drawn = async layer => {
        const { page } = await browser.scene(file, { view, props: { layer } })
        await page.waitForTimeout(600)
        await page.getByRole("button", { name: /^Country code/ }).click()
        await page.waitForTimeout(600)
        const result = await page.evaluate(() => {
          const list = document.querySelector('[data-slot="phone-input-content"]')
          const field = document.querySelector('[data-slot="phone-input-group"]').getBoundingClientRect()
          const box = list.getBoundingClientRect()
          // Where the element is drawn, not how, and what only says it is in the top layer.
          // max-height is the room left under or over the field, so it follows where the field is.
          const skipped = /^(top|left|right|bottom|inset.*|overlay|transform-origin|perspective-origin|max-height|max-block-size)$/
          const styles = {}
          for (const [name, node] of [["list", list], ["search", list.querySelector("input")], ["options", list.querySelector('[role="listbox"]')], ["option", list.querySelector('[role="option"]')]]) {
            const computed = getComputedStyle(node)
            for (const property of computed) if (!skipped.test(property)) styles[`${name} ${property}`] = computed.getPropertyValue(property)
          }
          const above = list.dataset.side === "top"
          return { styles, size: [list.offsetWidth, list.offsetHeight], offset: [Math.round(box.x - field.x), Math.round(above ? field.top - box.bottom : box.top - field.bottom)] }
        })
        await page.context().close()
        return result
      }
      const onPage = await drawn("page")
      for (const layer of ["Dialog", "Sheet", "AlertDialog"]) {
        try {
          const inLayer = await drawn(layer)
          const differing = Object.keys(onPage.styles).filter(key => onPage.styles[key] !== inLayer.styles[key]).map(key => `${key}: ${onPage.styles[key]} -> ${inLayer.styles[key]}`)
          assert.deepEqual(differing, [], "style")
          assert.deepEqual(inLayer.size, onPage.size, "size")
          assert.deepEqual(inLayer.offset, onPage.offset, "offset from the field")
          console.log(`${file}: ${layer}, ${view}, as on the page: ok (${inLayer.size.join(" by ")}, at ${inLayer.offset.join(", ")})`)
        } catch (error) {
          failed++
          console.log(`${file}: ${layer}, ${view}, as on the page: ${why(error).replace(/\s+/g, " ").slice(0, 600)}`)
        }
      }
    }
  }
} finally {
  await browser.stop()
}
process.exitCode = failed ? 1 : 0
