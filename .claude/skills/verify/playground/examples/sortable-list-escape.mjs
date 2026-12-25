// Escape around a pointer drag and a keyboard pick up, with a Dialog around the list and with a box of the app's own
// that keeps keydown to itself. jsdom has neither a Dialog's real layer nor focus on a press. About 20s.
import assert from "node:assert/strict"
import { start } from "../browser.mjs"

const files = ["sortable-list-escape.tsx", "sortable-list-escape.vue", "sortable-list-escape.svelte"]
const browser = await start()
let failed = 0
const check = async (file, name, props, run) => {
  const { page, errors } = await browser.scene(file, { props })
  const handle = page.getByRole("button", { name: "Move Alpha" })
  const dialog = page.getByRole("dialog")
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
    console.log(`FAIL ${file}: ${name}: ${error.message}`)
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
    // Not a check: what a Dialog does with Escape on a keyboard pick up, to compare between revisions.
    await check(file, "(print) Escape on a keyboard pick up in a Dialog", {}, async ({ page, handle, open }) => {
      await handle.focus()
      await page.keyboard.press("Space")
      await page.keyboard.press("Escape")
      console.log(`${file}: the Dialog ${(await open()) ? "stays open" : "closes"}`)
    })
  }
  console.log(failed ? `${failed} checks failed` : "escape checks passed")
  process.exitCode = failed ? 1 : 0
} finally {
  await browser.stop()
}
