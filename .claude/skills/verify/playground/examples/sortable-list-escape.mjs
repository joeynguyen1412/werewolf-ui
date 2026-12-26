// Escape around a pointer drag and a keyboard pick up, with a Dialog, Sheet or AlertDialog around the list and with a
// box of the app's own that keeps keydown to itself. jsdom has neither a Dialog's real layer nor focus on a press.
// About 40s.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const files = ["sortable-list-escape.tsx", "sortable-list-escape.vue", "sortable-list-escape.svelte"]
const browser = await start()
let failed = 0
const check = async (file, name, props, run) => {
  const { page, errors } = await browser.scene(file, { props })
  const handle = page.getByRole("button", { name: "Move Alpha" })
  const dialog = page.getByRole(props.layer === "AlertDialog" ? "alertdialog" : "dialog")
  const names = () => page.locator('[data-slot="sortable-list-content"]').allTextContents()
  const status = () => page.locator('[data-slot="sortable-list"] [role="status"]').textContent()
  // The dialog scales in, and a drag measures the rows where they are.
  await page.waitForTimeout(600)
  const drag = async () => {
    const box = await handle.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 60, { steps: 4 })
  }
  const open = async () => {
    await page.waitForTimeout(300)
    return dialog.isVisible()
  }
  try {
    await run({ page, handle, names, status, drag, open })
    assert.deepEqual(errors, [])
    console.log(`ok ${file}: ${name}`)
  } catch (error) {
    failed++
    console.log(`FAIL ${file}: ${name}: ${why(error)}`)
  }
  await page.context().close()
}
const canceled = "Move canceled. Alpha is back at position 1 of 2."
try {
  // One at a time first: the server prepares each framework's packages on the first visit.
  for (const file of files) await (await browser.scene(file)).page.context().close()
  for (const file of files) {
    for (const focus of ["on the handle", "nowhere"]) {
      await check(file, `Escape during a drag keeps the Dialog open, focus ${focus}`, {}, async ({ page, names, status, drag, open }) => {
        await drag()
        if (focus === "nowhere") await page.evaluate(() => document.activeElement.blur())
        await page.keyboard.press("Escape")
        await page.mouse.up()
        assert.equal(await open(), true, "the Dialog closed")
        assert.deepEqual(await names(), ["Alpha", "Beta"])
        assert.equal(await status(), canceled)
        // The drag is over, so the next Escape is the Dialog's.
        await page.keyboard.press("Escape")
        assert.equal(await open(), false, "the next Escape did not reach the Dialog")
      })
    }
    await check(file, "Escape after a drop reaches the Dialog", {}, async ({ page, names, drag, open }) => {
      await drag()
      await page.mouse.up()
      assert.deepEqual(await names(), ["Beta", "Alpha"])
      await page.keyboard.press("Escape")
      assert.equal(await open(), false)
    })
    await check(file, "Escape with no drag and no pick up reaches the Dialog", {}, async ({ page, handle, open }) => {
      await handle.focus()
      await page.keyboard.press("Escape")
      assert.equal(await open(), false)
    })
    await check(file, "a wrapper that stops keydown does not keep Escape from a drag", { wrapped: true }, async ({ page, names, status, drag }) => {
      await drag()
      await page.keyboard.press("Escape")
      await page.mouse.up()
      assert.deepEqual(await names(), ["Alpha", "Beta"])
      assert.equal(await status(), canceled)
    })
    await check(file, "a wrapper that stops keydown does not keep Escape from a pick up", { wrapped: true }, async ({ page, handle, names, status }) => {
      await handle.focus()
      await page.keyboard.press("Space")
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Escape")
      assert.deepEqual(await names(), ["Alpha", "Beta"])
      assert.equal(await status(), canceled)
    })
    await check(file, "only Escape is kept from the app, and only while the drag runs", {}, async ({ page, drag }) => {
      await page.evaluate(() => {
        window.heard = []
        document.addEventListener("keydown", event => window.heard.push(event.key))
      })
      await drag()
      await page.keyboard.press("/")
      await page.keyboard.press("Escape")
      await page.mouse.up()
      await page.keyboard.press("Escape")
      assert.deepEqual(await page.evaluate(() => window.heard), ["/", "Escape"])
    })
    for (const layer of ["Dialog", "Sheet", "AlertDialog"]) {
      for (const presses of [0, 3]) {
        await check(file, `Escape on a picked up row, ${presses} moves, keeps the ${layer} open`, { layer, rows: 4 }, async ({ page, handle, names, status, open }) => {
          await handle.focus()
          await page.keyboard.press("Space")
          for (let press = 0; press < presses; press++) await page.keyboard.press("ArrowDown")
          await page.keyboard.press("Escape")
          assert.equal(await open(), true, `the ${layer} closed`)
          assert.deepEqual(await names(), ["Alpha", "Beta", "Gamma", "Delta"])
          assert.equal(await status(), "Move canceled. Alpha is back at position 1 of 4.")
          assert.equal(await handle.evaluate(element => element === document.activeElement), true, "focus left the handle")
          // Nothing is picked up, so the next Escape is the layer's.
          await page.keyboard.press("Escape")
          assert.equal(await open(), false, `the next Escape did not reach the ${layer}`)
        })
      }
      await check(file, `Escape with nothing picked up closes the ${layer}`, { layer }, async ({ page, handle, open }) => {
        await handle.focus()
        await page.keyboard.press("Escape")
        assert.equal(await open(), false)
      })
    }
    await check(file, "Escape after a keyboard drop reaches the Dialog", {}, async ({ page, handle, open }) => {
      await handle.focus()
      await page.keyboard.press("Space")
      await page.keyboard.press("Space")
      await page.keyboard.press("Escape")
      assert.equal(await open(), false)
    })
    await check(file, "Escape after focus left the picked up handle reaches the Dialog", {}, async ({ page, handle, open }) => {
      await handle.focus()
      await page.keyboard.press("Space")
      await page.keyboard.press("Tab")
      await page.keyboard.press("Escape")
      assert.equal(await open(), false)
    })
    await check(file, "Escape on a pick up is not kept from the app's own keys before it", {}, async ({ page, handle }) => {
      await page.evaluate(() => {
        window.heard = []
        document.addEventListener("keydown", event => window.heard.push(event.key))
      })
      await handle.focus()
      await page.keyboard.press("Space")
      await page.keyboard.press("/")
      assert.deepEqual(await page.evaluate(() => window.heard), [" ", "/"])
    })
  }
  console.log(failed ? `${failed} checks failed` : "escape checks passed")
  process.exitCode = failed ? 1 : 0
} finally {
  await browser.stop()
}
