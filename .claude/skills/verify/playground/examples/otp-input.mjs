// Real-browser Chromium interaction checks for OtpInput (paste, overflow, invalid characters, onComplete idempotency, tab return, form submit, RTL).
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const browser = await start()
let failed = 0

try {
  const only = process.argv[2]
  const files = ["otp-input.tsx", "otp-input.vue", "otp-input.svelte"].filter(
    file => !only || file.endsWith(only === "react" ? "tsx" : only),
  )
  assert.ok(files.length, `No framework "${only}"`)

  for (const file of files) {
    const check = async (name, { dir, ...options } = {}, run) => {
      const { page, errors, shot } = await browser.scene(file, options)
      page.setDefaultTimeout(5_000)
      const input = page.locator('[data-slot="otp-input-input"]')
      const slots = page.locator('[data-slot="otp-input-slot"]')
      const settle = () => page.waitForTimeout(60)
      try {
        await input.waitFor()
        if (dir) await page.evaluate(d => { document.documentElement.dir = d }, dir)
        await run({ page, input, slots, settle })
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

    const paste = (input, text) =>
      input.evaluate((el, value) => {
        const dt = new DataTransfer()
        dt.setData("text/plain", value)
        el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }))
      }, text)

    await check("[pin-input.paste] formatted, clean overflow, middle caret, alphanumeric, and readOnly paste", { props: { length: 6 } }, async ({ page, input, slots, settle }) => {
      await input.focus()
      await paste(input, "12-34-56")
      await settle()
      assert.equal(await input.inputValue(), "123456")
      assert.deepEqual(await slots.allTextContents(), ["1", "2", "3", "4", "5", "6"])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete), ["123456"])
    })

    await check("[pin-input.paste] middle caret paste and clean excess digits stop at capacity", { props: { length: 6, defaultValue: "1234" } }, async ({ page, input, slots, settle }) => {
      await input.focus()
      await input.evaluate(el => el.setSelectionRange(2, 2))
      await paste(input, "9-8-7-6")
      await settle()
      assert.equal(await input.inputValue(), "129834")
      assert.deepEqual(await slots.allTextContents(), ["1", "2", "9", "8", "3", "4"])

      await input.evaluate(el => el.setSelectionRange(0, 6))
      await page.keyboard.insertText("777777777")
      await settle()
      assert.equal(await input.inputValue(), "777777")
    })

    await check("[pin-input.paste] split alphanumeric paste and all-invalid selection guard", { props: { variant: "split", pattern: "alphanumeric", defaultValue: "ab" } }, async ({ page, input, slots, settle }) => {
      await input.focus()
      await paste(input, "12-cd-34-ef-56")
      await settle()
      assert.equal(await input.inputValue(), "ab12cd34")
      assert.deepEqual(await slots.allTextContents(), ["a", "b", "1", "2", "c", "d", "3", "4"])

      await page.evaluate(() => window.set({ readOnly: true }))
      await input.evaluate(el => el.setSelectionRange(0, 8))
      await paste(input, "zzzzzzzz")
      await settle()
      assert.equal(await input.inputValue(), "ab12cd34")

      // All-invalid paste over a selection must not delete selected characters.
      await page.evaluate(() => window.set({ readOnly: false, variant: "joined", length: 4, pattern: "numeric" }))
      await settle()
      await input.evaluate(el => el.setSelectionRange(0, 8))
      await paste(input, "1-2-3-4")
      await settle()
      assert.equal(await input.inputValue(), "1234")
      await input.evaluate(el => el.setSelectionRange(1, 3))
      await paste(input, "abc-!")
      await settle()
      assert.equal(await input.inputValue(), "1234")
    })

    await check("[pin-input.edit] repeated characters and overflow capping", { props: { length: 4 } }, async ({ page, input, slots, settle }) => {
      await input.focus()
      await page.keyboard.type("111199")
      await settle()
      assert.equal(await input.inputValue(), "1111")
      assert.deepEqual(await slots.allTextContents(), ["1", "1", "1", "1"])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.value), ["1", "11", "111", "1111"])
    })

    await check("[pin-input.filter] invalid characters in numeric and alphanumeric modes neither advance nor complete", { props: { length: 4, defaultValue: "123" } }, async ({ page, input, slots, settle }) => {
      await input.focus()
      await page.keyboard.type("x- !")
      await settle()
      assert.equal(await input.inputValue(), "123")
      assert.equal(await slots.nth(3).getAttribute("data-active"), "true")
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.value ?? []), [])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete ?? []), [])

      await page.evaluate(() => window.set({ pattern: "alphanumeric" }))
      await settle()
      await page.keyboard.type("-")
      await settle()
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete ?? []), [])
      await page.keyboard.type("A")
      await settle()
      assert.equal(await input.inputValue(), "123A")
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete), ["123A"])
    })

    await check("[pin-input.remove] backspace compacts without underflow", { props: { length: 4, defaultValue: "12" } }, async ({ page, input, slots, settle }) => {
      await input.focus()
      await page.keyboard.press("Backspace")
      await page.keyboard.press("Backspace")
      await page.keyboard.press("Backspace")
      await settle()
      assert.equal(await input.inputValue(), "")
      assert.deepEqual(await slots.allTextContents(), ["", "", "", ""])
      assert.equal(await slots.nth(0).getAttribute("data-active"), "true")
    })

    await check("[pin-input.sync] controlled rejection holds DOM value until accepted", { props: { length: 4, value: "12" } }, async ({ page, input, slots, settle }) => {
      await page.evaluate(() => window.scenarioApp.hold())
      await input.focus()
      await page.keyboard.type("3")
      await settle()
      assert.equal(await input.inputValue(), "12")
      assert.deepEqual(await slots.allTextContents(), ["1", "2", "", ""])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.value), ["123"])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete ?? []), [])

      await page.evaluate(() => window.scenarioApp.accept())
      await settle()
      assert.equal(await input.inputValue(), "123")
      await page.keyboard.type("4")
      await page.evaluate(() => window.scenarioApp.accept())
      await settle()
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete), ["1234"])
    })

    await check("[pin-input.edit] [pin-input.paste] onComplete idempotency across rerenders, overflow, and refill", { props: { length: 4, defaultValue: "123" } }, async ({ page, input, settle }) => {
      await input.focus()
      await page.keyboard.type("456x")
      await settle()
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete), ["1234"])

      await page.evaluate(() => window.set({ tick: 1 }))
      await input.evaluate(el => el.setSelectionRange(0, 4))
      await paste(input, "99-99")
      await settle()
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete), ["1234"])

      await page.keyboard.press("Backspace")
      await page.keyboard.type("8")
      await settle()
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.complete), ["1234", "9998"])
    })

    await check("[pin-input.return] [pin-input.click] [pin-input.submit] [pin-input.rtl] focus return, form submit, and RTL typing", { dir: "rtl", props: { length: 4, name: "code", required: true } }, async ({ page, input, slots, settle }) => {
      await page.locator('[data-slot="otp-input"]').click()
      await settle()
      assert.equal(await input.evaluate(el => document.activeElement === el), true)
      assert.equal(await slots.nth(0).getAttribute("data-active"), "true")

      // Required empty form blocks submit.
      await page.locator("#submit").click()
      await settle()
      assert.equal(await page.locator("#submits").textContent(), "[]")

      await input.focus()
      await page.keyboard.type("12")
      await page.keyboard.press("Tab")
      assert.equal(await page.locator("#next").evaluate(el => document.activeElement === el), true)
      await page.keyboard.press("Shift+Tab")
      assert.equal(await input.evaluate(el => document.activeElement === el), true)
      assert.equal(await slots.nth(2).getAttribute("data-active"), "true")

      await page.keyboard.type("34")
      await page.locator("#submit").click()
      await settle()
      assert.equal(await page.locator("#submits").textContent(), '["1234"]')
    })
  }
} finally {
  await browser.stop()
}

if (failed) process.exitCode = 1
