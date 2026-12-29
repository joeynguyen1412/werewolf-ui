// Plays apps/docs/test/file-upload-scenarios.json in Chromium and verifies real-browser FileUpload interactions
// (filechooser count, file re-selection, DataTransfer dragenter/dragleave across children, validation, disabled mid-drag, outside drop, focus recovery, zoom).
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/file-upload-scenarios.json", import.meta.url),
  files: ["file-upload.tsx", "file-upload.vue", "file-upload.svelte"],
})

const files = ["file-upload.tsx", "file-upload.vue", "file-upload.svelte"]
const browser = await start()
let failed = 0

async function check(file, name, options, run) {
  const { page, errors, shot } = await browser.scene(file, options)
  page.setDefaultTimeout(5_000)
  try {
    await run(page)
    assert.deepEqual(errors, [])
    console.log(`${file}: ${name}: ok`)
  } catch (error) {
    failed++
    console.error(`${file}: ${name}: ${why(error)}`)
    await shot(`${file}-${name.replace(/[^a-z0-9]+/gi, "-")}`)
  } finally {
    await page.context().close()
  }
}

const dispatchFileDrag = async (page, selector, type, items = [{ name: "photo.png", type: "image/png", size: 500 }]) =>
  page.evaluate(({ selector, type, items }) => {
    const target = document.querySelector(selector)
    if (!target) throw new Error(`Missing target ${selector}`)
    const dt = new DataTransfer()
    for (const item of items) {
      const f = new File(["x".repeat(Math.min(item.size, 32))], item.name, { type: item.type })
      if (item.size > 32) Object.defineProperty(f, "size", { value: item.size })
      dt.items.add(f)
    }
    const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt })
    target.dispatchEvent(event)
    return { defaultPrevented: event.defaultPrevented, dropEffect: dt.dropEffect }
  }, { selector, type, items })

try {
  for (const file of files) {
    await check(file, "file-upload.nested: clicking picker, dropzone padding, and hint each open one chooser", { props: { hint: "PDF only" } }, async (page) => {
      let choosers = 0
      page.on("filechooser", () => {
        choosers++
      })
      await page.locator('[data-slot="file-upload-browse"]').click()
      await page.waitForTimeout(120)
      assert.equal(choosers, 1, "browse click should open one chooser")

      const zoneBox = await page.locator('[data-slot="file-upload-dropzone"]').boundingBox()
      await page.mouse.click(zoneBox.x + 8, zoneBox.y + 8)
      await page.waitForTimeout(120)
      assert.equal(choosers, 2, "dropzone padding click should open one chooser")

      await page.locator('[data-slot="file-upload-hint"]').click()
      await page.waitForTimeout(120)
      assert.equal(choosers, 3, "hint click should open one chooser")
    })

    await check(file, "file-upload.drag: picker re-selects the same file after removal and DataTransfer drag crosses children without flicker", { props: { multiple: true, hint: "PNG or PDF" } }, async (page) => {
      const payload = { name: "report.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }

      const [firstChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.locator('[data-slot="file-upload-browse"]').click(),
      ])
      await firstChooser.setFiles(payload)
      await page.waitForTimeout(100)
      assert.deepEqual(await page.locator('[data-slot="file-upload-name"]').allTextContents(), ["report.pdf"])

      await page.locator('[data-slot="file-upload-remove"]').click()
      await page.waitForTimeout(400)
      assert.equal(await page.locator('[data-slot="file-upload-item"]').count(), 0)

      // Re-selecting the exact same file must trigger change because input.value was reset.
      const [secondChooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.locator('[data-slot="file-upload-browse"]').click(),
      ])
      await secondChooser.setFiles(payload)
      await page.waitForTimeout(100)
      assert.deepEqual(await page.locator('[data-slot="file-upload-name"]').allTextContents(), ["report.pdf"])

      // Drag across dropzone -> label -> browse -> hint -> dropzone without losing data-dragging.
      const states = []
      await dispatchFileDrag(page, '[data-slot="file-upload-dropzone"]', "dragenter")
      states.push(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"))

      await dispatchFileDrag(page, '[data-slot="file-upload-label"]', "dragenter")
      await dispatchFileDrag(page, '[data-slot="file-upload-dropzone"]', "dragleave")
      states.push(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"))

      await dispatchFileDrag(page, '[data-slot="file-upload-browse"]', "dragenter")
      await dispatchFileDrag(page, '[data-slot="file-upload-label"]', "dragleave")
      states.push(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"))

      await dispatchFileDrag(page, '[data-slot="file-upload-hint"]', "dragenter")
      await dispatchFileDrag(page, '[data-slot="file-upload-browse"]', "dragleave")
      states.push(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"))

      assert.deepEqual(states, ["true", "true", "true", "true"])

      await dispatchFileDrag(page, '[data-slot="file-upload-hint"]', "drop", [{ name: "photo.png", type: "image/png", size: 500 }])
      await page.waitForTimeout(100)
      assert.equal(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"), null)
      assert.deepEqual(await page.locator('[data-slot="file-upload-name"]').allTextContents(), ["report.pdf", "photo.png"])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.filesAdd), [["report.pdf"], ["report.pdf"], ["photo.png"]])
    })

    await check(file, "file-upload.reject & file-upload.wildcard & file-upload.size: validation error states for accept, maxSize, and maxFiles", { props: { multiple: true, accept: "image/*,.pdf", maxSize: 1000, maxFiles: 2 } }, async (page) => {
      await dispatchFileDrag(page, '[data-slot="file-upload-dropzone"]', "drop", [
        { name: "photo.png", type: "image/png", size: 500 },
        { name: "huge.pdf", type: "application/pdf", size: 2500 },
        { name: "notes.txt", type: "text/plain", size: 50 },
      ])
      await page.waitForTimeout(100)
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.filesAdd), [["photo.png"]])
      assert.equal(await page.locator('[data-slot="file-upload-item-error"]').textContent(), "Larger than 1.0 KB")
      assert.equal(await page.locator('[data-slot="file-upload-error"]').getAttribute("role"), "alert")
      assert.equal(await page.locator('[data-slot="file-upload-error"]').textContent(), "You can add up to 2 files")

      await page.locator('[data-slot="file-upload-remove"]').nth(1).click()
      await page.waitForTimeout(250)
      await dispatchFileDrag(page, '[data-slot="file-upload-dropzone"]', "drop", [{ name: "notes.txt", type: "text/plain", size: 50 }])
      await page.waitForTimeout(100)
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.filesAdd), [["photo.png"]])
      assert.equal(await page.locator('[data-slot="file-upload-item-error"]').textContent(), "Not an accepted file type")
      assert.equal(await page.locator('[data-slot="file-upload-status"]').textContent(), "notes.txt, Not an accepted file type")
    })

    await check(file, "file-upload.disabled: disabling mid-drag clears drag cues and dropping attaches nothing without navigating", { props: { multiple: true } }, async (page) => {
      const beforeUrl = page.url()
      await dispatchFileDrag(page, '[data-slot="file-upload-dropzone"]', "dragenter")
      assert.equal(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"), "true")

      await page.evaluate(() => window.set({ disabled: true }))
      await page.waitForTimeout(80)
      assert.equal(await page.locator('[data-slot="file-upload-dropzone"]').getAttribute("data-dragging"), null)
      assert.equal(await page.locator('[data-slot="file-upload"]').getAttribute("data-dragging"), null)

      const over = await dispatchFileDrag(page, "#outside", "dragover")
      const drop = await dispatchFileDrag(page, "#outside", "drop")
      assert.equal(over.defaultPrevented, true, "dragover outside enabled dropzone should prevent navigation")
      assert.equal(drop.defaultPrevented, true, "drop outside enabled dropzone should prevent navigation")
      assert.equal(page.url(), beforeUrl)
      assert.equal(await page.locator('[data-slot="file-upload-item"]').count(), 0)
    })

    await check(file, "file-upload.outside-drop: dropping outside the dropzone prevents page navigation and attaches nothing", {}, async (page) => {
      const beforeUrl = page.url()
      const over = await dispatchFileDrag(page, "#outside", "dragover")
      const drop = await dispatchFileDrag(page, "#outside", "drop")
      assert.equal(over.defaultPrevented, true)
      assert.equal(drop.defaultPrevented, true)
      assert.equal(page.url(), beforeUrl)
      assert.equal(await page.locator('[data-slot="file-upload-item"]').count(), 0)
    })

    await check(file, "file-upload.cancel: dismissing replacement chooser preserves existing file and does not reopen", { props: { defaultValue: [{ id: "a", name: "brief.pdf", type: "application/pdf", size: 482000, status: "done" }] } }, async (page) => {
      let choosers = 0
      page.on("filechooser", () => {
        choosers++
      })
      await page.locator('[data-slot="file-upload-input"]').focus()
      await page.keyboard.press("Enter")
      await page.waitForTimeout(150)
      assert.equal(choosers, 1)
      await page.keyboard.press("Escape")
      await page.waitForTimeout(150)
      assert.equal(choosers, 1)
      assert.deepEqual(await page.locator('[data-slot="file-upload-name"]').allTextContents(), ["brief.pdf"])
    })

    await check(file, "file-upload.remove: focus recovers to input when deleting focused row via keyboard or external value change", {
      props: {
        multiple: true,
        value: [
          { id: "a", name: "a.png", type: "image/png", size: 1000, status: "done" },
          { id: "b", name: "b.pdf", type: "application/pdf", size: 2000, status: "done" },
        ],
      },
    }, async (page) => {
      await page.locator('[data-slot="file-upload-remove"]').first().focus()
      await page.keyboard.press("Enter")
      await page.waitForTimeout(400)
      assert.deepEqual(await page.locator('[data-slot="file-upload-name"]').allTextContents(), ["b.pdf"])
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-slot")), "file-upload-input")

      // External deletion while row's remove button is focused must also recover focus to the input.
      await page.locator('[data-slot="file-upload-remove"]').first().focus()
      await page.evaluate(() => window.set({ value: [] }))
      await page.waitForTimeout(400)
      assert.equal(await page.locator('[data-slot="file-upload-item"]').count(), 0)
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-slot")), "file-upload-input")
    })

    await check(file, "file-upload.zoom: long filename and remove button stay distinguishable in narrow layout", {
      view: "phone",
      props: {
        defaultValue: [
          { id: "long", name: "very-long-quarterly-financial-statement-2026-final-approved-copy.pdf", type: "application/pdf", size: 482000, status: "done" },
        ],
      },
    }, async (page) => {
      const nameBox = await page.locator('[data-slot="file-upload-name"]').boundingBox()
      const removeBox = await page.locator('[data-slot="file-upload-remove"]').boundingBox()
      assert.ok(nameBox && nameBox.width > 0 && nameBox.height > 0)
      assert.ok(removeBox && removeBox.width > 0 && removeBox.height > 0)
      assert.ok(nameBox.x + nameBox.width <= removeBox.x + 1, `filename (${nameBox.x + nameBox.width}) overlaps remove (${removeBox.x})`)
    })
  }
} finally {
  await browser.stop()
}

if (failed || process.exitCode) process.exitCode = 1
