// Escape with a PhoneInput's country list open in a Dialog, Sheet or AlertDialog: the first closes only the list and
// puts focus back on its trigger, the next closes the layer. Also searching and picking a country in the layer, that
// nothing clips the list, that it looks and sits there as it does on the page, and that it lines up with the field:
// under it and over it, in right to left, while it scales in, and in a browser without showPopover, where a layer is
// the containing block of the list. jsdom shows none of this.
// `node phone-input-dialog.mjs vue` runs one framework. About 90s.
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
          return { styles, size: [list.offsetWidth, list.offsetHeight], offset: [Math.round(box.x - field.x) || 0, Math.round(above ? field.top - box.bottom : box.top - field.bottom)] }
        })
        await page.context().close()
        return result
      }
      const onPage = await drawn("page")
      // Left edges level with the field, and the gap the list asks for.
      try {
        assert.deepEqual(onPage.offset, [0, 4], "offset from the field")
        console.log(`${file}: page, ${view}, lines up with the field: ok`)
      } catch (error) {
        failed++
        console.log(`${file}: page, ${view}, lines up with the field: ${why(error).replace(/\s+/g, " ")}`)
      }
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
    // Where the list is, against the field: how far its leading edge is off, and the gap between the two.
    for (const view of ["desktop", "phone"]) {
      for (const layer of ["page", "Dialog"]) {
        for (const place of ["under the field", "over the field", "in right to left", "scrolled while it grows", "without showPopover"]) {
          if (layer === "page" && place === "without showPopover") continue
          const { page } = await browser.scene(file, { view, props: { layer } })
          const measure = () => page.evaluate(() => {
            const list = document.querySelector('[data-slot="phone-input-content"]')
            const field = document.querySelector('[data-slot="phone-input-group"]').getBoundingClientRect()
            const box = list.getBoundingClientRect()
            const above = list.dataset.side === "top"
            const edge = document.documentElement.dir === "rtl" ? box.right - field.right : box.left - field.left
            return [list.dataset.side, Math.round(edge) || 0, Math.round(above ? field.top - box.bottom : box.top - field.bottom)]
          })
          try {
            await page.waitForTimeout(600)
            if (place === "without showPopover") await page.evaluate(() => { delete HTMLElement.prototype.showPopover })
            if (place === "in right to left") await page.evaluate(() => { document.documentElement.dir = "rtl" })
            // A short screen leaves more room over a centred layer's field than under it; on the page the field moves.
            if (place === "over the field" && layer !== "page") await page.setViewportSize({ width: page.viewportSize().width, height: 520 })
            if (place === "over the field" && layer === "page") await page.locator('[data-slot="phone-input"]').evaluate(element => Object.assign(element.parentElement.style, { position: "fixed", bottom: "0", left: "40px" }))
            await page.getByRole("button", { name: /^Country code/ }).click()
            if (place === "scrolled while it grows") {
              await page.waitForTimeout(40)
              await page.evaluate(() => window.dispatchEvent(new Event("scroll")))
            }
            await page.waitForTimeout(600)
            const expected = [place === "over the field" ? "top" : "bottom", 0, 4]
            assert.deepEqual(await measure(), expected, "open")
            await page.evaluate(() => {
              window.dispatchEvent(new Event("scroll"))
              window.dispatchEvent(new Event("resize"))
            })
            await page.waitForTimeout(200)
            assert.deepEqual(await measure(), expected, "after a scroll and a resize")
            console.log(`${file}: ${layer}, ${view}, ${place}: ok`)
          } catch (error) {
            failed++
            console.log(`${file}: ${layer}, ${view}, ${place}: ${why(error).replace(/\s+/g, " ")}`)
          }
          await page.context().close()
        }
      }
    }
  }
} finally {
  await browser.stop()
}
process.exitCode = failed ? 1 : 0
