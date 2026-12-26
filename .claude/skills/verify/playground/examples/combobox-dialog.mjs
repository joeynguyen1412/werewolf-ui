// A Combobox inside a Dialog: the first Escape closes its list and the Dialog stays. jsdom runs no microtask between two
// listeners of one key, so only a real browser shows the list's close handing the same key on to the Dialog. React also
// needs one copy of its popup layer package, or its Dialog and Combobox don't see each other.
import assert from "node:assert/strict"
import { start } from "../browser.mjs"

const browser = await start()
try {
  for (const file of ["combobox-dialog.tsx", "combobox-dialog.vue", "combobox-dialog.svelte"]) {
    // Then with a wrapper that keeps keys, which the Dialog never hears: the list still closes.
    for (const stopKeys of [false, true]) {
      const { page, errors } = await browser.scene(file, { props: { stopKeys } })
      const field = page.getByRole("combobox", { name: "Fruit" })
      const press = async key => {
        await page.keyboard.press(key)
        await page.waitForTimeout(400)
        return { dialogs: await page.getByRole("dialog").count(), expanded: (await field.count()) ? await field.getAttribute("aria-expanded") : null }
      }
      const name = `${file}${stopKeys ? " in a wrapper" : ""}`
      console.log(`checking ${name}`)
      await field.focus()
      await press("ArrowDown")
      assert.deepEqual(await press("Escape"), { dialogs: 1, expanded: "false" }, `${name}: the first Escape`)
      // The React Dialog listens on the document, so a wrapper of the app cannot keep the key from it.
      const second = stopKeys && !file.endsWith(".tsx") ? { dialogs: 1, expanded: "false" } : { dialogs: 0, expanded: null }
      assert.deepEqual(await press("Escape"), second, `${name}: the second Escape`)
      // The scene gives its Dialog no description.
      assert.deepEqual(errors.filter(error => !error.includes("aria-describedby")), [])
      console.log(`${name}: ok`)
      await page.context().close()
    }
  }
} finally {
  await browser.stop()
}
