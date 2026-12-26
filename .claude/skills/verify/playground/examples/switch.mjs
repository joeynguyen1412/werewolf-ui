import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const { scene, stop } = await start()
let failed = false
try {
  for (const file of ["switch.tsx", "switch.vue", "switch.svelte"]) {
    const { page, errors, shot } = await scene(file, { view: "phone" })
    try {
      const control = page.getByRole("switch", { name: "Wi-Fi" })
      const state = page.getByTestId("state")
      assert.equal(await state.textContent(), "undefined")
      await control.tap()
      assert.equal(await state.textContent(), "true", "a tap reaches the bound variable")
      // Chromium holds a tapped button down a little longer, and a Space held over its release clicks nothing.
      await page.waitForFunction(() => !document.querySelector('[role="switch"]').matches(":active"))
      await control.focus()
      await page.keyboard.press("Space")
      assert.equal(await state.textContent(), "false", "Space turns it off")
      assert.deepEqual(errors, [])
      console.log(`${file}: ok`)
    } catch (error) {
      failed = true
      console.error(`${file}: ${why(error)}`)
    }
    await shot(file)
  }
} finally {
  await stop()
}
process.exitCode = failed ? 1 : 0
