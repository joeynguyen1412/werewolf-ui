// Escape with a PhoneInput's country list open in a Dialog, Sheet or AlertDialog: the first closes only the list and
// puts focus back on its trigger, the next closes the layer. jsdom shows neither the layers nor where focus goes.
// `node phone-input-dialog.mjs vue` runs one framework. About 30s.
import assert from "node:assert/strict"
import { start } from "../browser.mjs"

const only = process.argv[2]
const files = ["tsx", "vue", "svelte"].filter(kind => !only || only === kind || (only === "react" && kind === "tsx")).map(kind => `phone-input-dialog.${kind}`)
const browser = await start()
let failed = 0
try {
  for (const file of files) {
    for (const layer of ["Dialog", "Sheet", "AlertDialog"]) {
      for (const opened of ["by keyboard", "by a press", "while an app handles Escape"]) {
        // The Svelte Dialog closes on an Escape the app took, with or without a list, so there is nothing to check there.
        if (opened === "while an app handles Escape" && file.endsWith(".svelte")) continue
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
          console.log(`${file}: ${layer}, ${opened}: ${error.message}`)
        }
        await page.context().close()
      }
    }
  }
} finally {
  await browser.stop()
}
process.exitCode = failed ? 1 : 0
