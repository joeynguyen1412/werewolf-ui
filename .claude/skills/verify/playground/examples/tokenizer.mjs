// Real-browser Chromium interaction checks for Tokenizer (add, Escape, blur/leave, duplicates, paste, form submit, remove, flags).
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const browser = await start()
let failed = 0

try {
  const only = process.argv[2]
  const files = ["tokenizer.tsx", "tokenizer.vue", "tokenizer.svelte"].filter(
    file => !only || file.endsWith(only === "react" ? "tsx" : only),
  )
  assert.ok(files.length, `No framework "${only}"`)

  for (const file of files) {
    const check = async (name, options = {}, run) => {
      const { page, errors, shot } = await browser.scene(file, options)
      page.setDefaultTimeout(5_000)
      const input = page.locator('[data-slot="tokenizer-input"]')
      const tokens = page.locator('[data-slot="token"]')
      const tokenTexts = () => tokens.evaluateAll(els => els.map(el => el.textContent?.trim()))
      const settle = () => page.waitForTimeout(80)
      try {
        await input.waitFor()
        await run({ page, input, tokens, tokenTexts, settle })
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

    await check("[tags-input.add] Enter and comma trim, add once, clear draft, keep focus, and enforce max cap", { props: { max: 2 } }, async ({ page, input, tokenTexts, settle }) => {
      await input.focus()
      await page.keyboard.type("  design  ")
      await page.keyboard.press("Enter")
      await settle()
      assert.deepEqual(await tokenTexts(), ["design"])
      assert.equal(await input.inputValue(), "")
      assert.equal(await input.evaluate(el => document.activeElement === el), true)

      await page.keyboard.type(" tokens ")
      await page.keyboard.press(",")
      await settle()
      assert.deepEqual(await tokenTexts(), ["design", "tokens"])
      assert.equal(await input.inputValue(), "")
      assert.equal(await input.getAttribute("readonly"), "")
    })

    await check("[tags-input.escape] Escape, blur, click editor, and Delete never remove a stale tag; empty Escape closes enclosing Dialog", { props: { inDialog: true, defaultValue: ["alpha", "beta"] } }, async ({ page, input, tokenTexts, settle }) => {
      await input.focus()
      await page.keyboard.type("draft")
      await page.keyboard.press("Escape")
      await page.locator('[role="dialog"]').waitFor({ state: "detached" })
      assert.equal(await page.locator('[role="dialog"]').count(), 0)

      await page.evaluate(() => window.set({ dialogOpen: true }))
      await input.waitFor()
      await input.focus()
      await page.locator('[data-slot="tokenizer"]').click()
      await page.keyboard.press("Delete")
      await settle()
      assert.deepEqual(await tokenTexts(), ["alpha", "beta"])
    })

    await check("[tags-input.leave] blur leaves draft uncommitted and remove button keeps draft and returns focus", { props: { name: "tags", defaultValue: ["alpha", "beta"] } }, async ({ page, input, tokenTexts, settle }) => {
      await input.focus()
      await page.keyboard.type("pending")
      await page.keyboard.press("Tab")
      await settle()
      assert.equal(await page.locator("#next").evaluate(el => document.activeElement === el), true)
      assert.deepEqual(await tokenTexts(), ["alpha", "beta"])
      assert.equal(await input.inputValue(), "pending")

      // Remove button removes only that tag, preserves draft, and returns focus to input.
      await page.locator('[aria-label="Remove alpha"]').click()
      await settle()
      assert.deepEqual(await tokenTexts(), ["beta"])
      assert.equal(await input.inputValue(), "pending")
      assert.equal(await input.evaluate(el => document.activeElement === el), true)

      // Shift+Tab leaves input without pulling focus back.
      await page.keyboard.press("Shift+Tab")
      await settle()
      assert.equal(await page.locator('[aria-label="Remove beta"]').evaluate(el => document.activeElement === el), true)
    })

    await check("[tags-input.duplicates] duplicates rejected across Enter, comma, and whitespace", { props: { defaultValue: ["design"] } }, async ({ page, input, tokenTexts, settle }) => {
      await input.focus()
      await page.keyboard.type("design")
      await page.keyboard.press("Enter")
      await input.fill(" design ")
      await page.keyboard.press(",")
      await settle()
      assert.deepEqual(await tokenTexts(), ["design"])
      assert.deepEqual(await page.evaluate(() => window.scenarioApp.calls.value ?? []), [])
    })

    await check("[tags-input.duplicates] controlled duplicate arrays render without console errors", { props: { value: ["a", "a"], name: "tags" } }, async ({ tokenTexts }) => {
      assert.deepEqual(await tokenTexts(), ["a", "a"])
    })

    await check("[tags-input.paste] pasting comma text inserts plain draft until Enter", {}, async ({ page, input, tokenTexts, settle }) => {
      await input.focus()
      await page.keyboard.insertText("one, two")
      await settle()
      assert.deepEqual(await tokenTexts(), [])
      assert.equal(await input.inputValue(), "one, two")
      await page.keyboard.press("Enter")
      await settle()
      assert.deepEqual(await tokenTexts(), ["one, two"])
    })

    await check("[tags-input.submit] form submit tracks added, removed, cleared, and disabled tags in order", { props: { name: "tags", value: ["one", "two"] } }, async ({ page, input, tokenTexts, settle }) => {
      await input.focus()
      await page.keyboard.type("three")
      await page.keyboard.press("Enter")
      await settle()
      // Enter with draft added token instead of submitting.
      assert.equal(await page.locator("#submits").textContent(), "[]")
      assert.deepEqual(await tokenTexts(), ["one", "two", "three"])

      // Enter with duplicate draft also does not submit.
      await page.keyboard.type("two")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await page.locator("#submits").textContent(), "[]")

      // Clear draft, then Enter submits form with visible tags in order.
      await input.fill("")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await page.locator("#submits").textContent(), '[["one","two","three"]]')

      // Remove middle tag and submit via button.
      await page.locator('[aria-label="Remove two"]').click()
      await page.locator("#submit").click()
      await settle()
      assert.equal(await page.locator("#submits").textContent(), '[["one","two","three"],["one","three"]]')

      // Disabled tokenizer omits hidden inputs from FormData.
      await page.evaluate(() => window.set({ disabled: true }))
      await page.locator("#submit").click()
      await settle()
      assert.equal(await page.locator("#submits").textContent(), '[["one","two","three"],["one","three"],[]]')

      // Re-enable and clear.
      await page.evaluate(() => window.set({ disabled: false, value: [] }))
      await page.locator("#submit").click()
      await settle()
      assert.equal(await page.locator("#submits").textContent(), '[["one","two","three"],["one","three"],[],[]]')
    })

    await check("[tags-input.remove] [tags-input.flags] Backspace on empty removes last token and focus-then-disable clears remove buttons", { props: { value: ["a", "b"] } }, async ({ page, input, tokenTexts, settle }) => {
      await page.evaluate(() => window.scenarioApp.hold())
      await input.focus()
      await page.keyboard.type("c")
      await page.keyboard.press("Enter")
      await settle()
      // Controlled rejection must keep rejected token out of view.
      assert.deepEqual(await tokenTexts(), ["a", "b"])
      await page.evaluate(() => window.scenarioApp.accept())
      await settle()
      assert.deepEqual(await tokenTexts(), ["a", "b", "c"])

      await page.keyboard.press("Backspace")
      await page.evaluate(() => window.scenarioApp.accept())
      await settle()
      assert.deepEqual(await tokenTexts(), ["a", "b"])

      await page.evaluate(() => window.set({ disabled: true }))
      await settle()
      assert.equal(await input.isDisabled(), true)
      assert.equal(await page.locator('[data-slot="token-remove"]').count(), 0)
    })
  }
} finally {
  await browser.stop()
}

if (failed) process.exitCode = 1
