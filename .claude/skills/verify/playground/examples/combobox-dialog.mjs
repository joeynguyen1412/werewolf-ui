// A Combobox inside a Dialog: the first Escape closes its list and the Dialog stays. jsdom runs no microtask between two
// listeners of one key, so only a real browser shows the list's close handing the same key on to the Dialog. React is not
// here: this repository installs two copies of the React popup layer, so its Dialog and Combobox don't see each other
// (an app gets one copy).
import assert from "node:assert/strict"
import { start } from "../browser.mjs"

const browser = await start()
try {
  for (const file of ["combobox-dialog.vue", "combobox-dialog.svelte"]) {
    const { page, errors } = await browser.scene(file)
    const field = page.getByRole("combobox", { name: "Fruit" })
    const escape = async () => {
      await page.keyboard.press("Escape")
      await page.waitForTimeout(400)
      return { dialogs: await page.getByRole("dialog").count(), expanded: (await field.count()) ? await field.getAttribute("aria-expanded") : null }
    }
    await field.focus()
    await page.keyboard.press("ArrowDown")
    await page.waitForTimeout(400)
    assert.deepEqual(await escape(), { dialogs: 1, expanded: "false" }, `${file}: the first Escape`)
    assert.deepEqual(await escape(), { dialogs: 0, expanded: null }, `${file}: the second Escape`)
    // The scene gives its Dialog no description.
    assert.deepEqual(errors.filter(error => !error.includes("aria-describedby")), [])
    console.log(`${file}: ok`)
    await page.context().close()
  }
} finally {
  await browser.stop()
}
