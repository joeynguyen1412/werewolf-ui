// Real-browser Chromium interaction checks for RichTextEditor (selection, caret, paste sanitization, link bar, undo/redo, IME, lists, readonly, placeholder, shortcuts, count).
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const browser = await start()
let failed = 0

try {
  const only = process.argv[2]
  const files = ["rich-text-editor.tsx", "rich-text-editor.vue", "rich-text-editor.svelte"].filter(
    file => !only || file.endsWith(only === "react" ? "tsx" : only),
  )
  assert.ok(files.length, `No framework "${only}"`)

  for (const file of files) {
    const check = async (name, props, run) => {
      const { page, errors, shot } = await browser.scene(file, { props })
      page.setDefaultTimeout(5_000)
      const content = page.locator('[data-slot="rich-text-editor-content"]')
      const tool = key => page.locator(`[data-tool="${key}"]`)
      const settle = () => page.waitForTimeout(80)
      try {
        await content.waitFor()
        const mod = await page.evaluate(() => (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "Meta" : "Control"))
        await run({ page, content, tool, settle, mod })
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

    await check("[rich-text.selection] toolbar formatting applies only to selected range across formatted nodes and preserves selection", { defaultValue: "<p>Hello <strong>bold</strong> world</p>" }, async ({ page, content, tool, settle }) => {
      await content.evaluate(el => {
        el.focus()
        const p = el.querySelector("p")
        const range = document.createRange()
        range.setStart(p.firstChild, 3)
        range.setEnd(p.lastChild, 3)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(range)
      })
      await settle()
      await tool("italic").click()
      await settle()
      const state = await content.evaluate(el => ({
        html: el.editor.getHTML(),
        selected: window.getSelection()?.toString() ?? "",
        focused: document.activeElement === el,
      }))
      assert.equal(state.html, "<p>Hel<em>lo </em><strong><em>bold</em></strong><em> wo</em>rld</p>")
      assert.equal(state.selected, "lo bold wo")
      assert.equal(state.focused, true)
    })

    await check("[rich-text.caret] controlled rerenders preserve mid-paragraph caret, and switching documents isolates selection and undo history", { value: "<p>Hello world</p>", placeholder: "First" }, async ({ page, content, tool, settle, mod }) => {
      await content.evaluate(el => {
        el.focus()
        el.editor.commands.setTextSelection(6)
      })
      await settle()
      await page.keyboard.type(" there")
      await settle()
      await page.evaluate(() => window.set({ placeholder: "Updated" }))
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Hello there world</p>")
      await page.keyboard.type("!")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Hello there! world</p>")

      // Select text in Doc A, then switch controlled document to Doc B.
      await content.evaluate(el => el.editor.commands.setTextSelection({ from: 2, to: 10 }))
      await page.evaluate(() => window.set({ value: "<p>Second document</p>" }))
      await settle()
      const afterSwitch = await content.evaluate(el => ({
        html: el.editor.getHTML(),
        empty: el.editor.state.selection.empty,
        selected: window.getSelection()?.toString() ?? "",
        undoDisabled: document.querySelector('[data-tool="undo"]').disabled,
      }))
      assert.equal(afterSwitch.html, "<p>Second document</p>")
      assert.equal(afterSwitch.empty, true)
      assert.equal(afterSwitch.selected, "")
      assert.equal(afterSwitch.undoDisabled, true)
      await page.keyboard.press(`${mod}+z`)
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Second document</p>")
    })

    await check("[rich-text.paste] pasted HTML strips unsupported formatting, scripts, event handlers, and unsafe URLs across save and reopen", { toolbar: ["bold", "italic", "|", "link"] }, async ({ page, content, settle }) => {
      const dirty =
        '<h2>Heading</h2><ul><li><p>Item</p></li></ul><p><strong>Keep bold</strong> <em>Keep italic</em> <u>Drop underline</u> <span style="color: red">Span</span> <script>window.__xss=1</script><img src="x" onerror="window.__xss=2"><a href="javascript:alert(1)">BadLink</a> <a href="data:text/html,hi">DataLink</a> <a href="https://example.com" onclick="evil()">GoodLink</a></p>'
      await content.evaluate((el, html) => {
        el.focus()
        const dt = new DataTransfer()
        dt.setData("text/html", html)
        dt.setData("text/plain", "fallback")
        el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }))
      }, dirty)
      await settle()
      const saved = await page.evaluate(() => window.scenarioApp.calls.value.at(-1))
      assert.ok(saved.includes("<strong>Keep bold</strong>"))
      assert.ok(saved.includes("<em>Keep italic</em>"))
      assert.ok(saved.includes('href="https://example.com"'))
      assert.equal(/<h2|<ul|<u\b|<script|<img|style=|onclick=|javascript:|data:text\/html/i.test(saved), false)
      assert.equal(await page.evaluate(() => window.__xss), undefined)

      // Save and reopen via unmount/remount with saved value.
      await page.evaluate(() => window.set({ mounted: false }))
      await settle()
      await page.evaluate(html => window.set({ mounted: true, defaultValue: html }), saved)
      await content.waitFor()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), saved)
    })

    await check("[rich-text.link] Escape and Cancel return focus and keep selection; lifecycle updates and rejects unsafe schemes even on empty selection", { defaultValue: "<p>Read Docs now</p>" }, async ({ page, content, tool, settle, mod }) => {
      await content.evaluate(el => {
        el.focus()
        el.editor.commands.setTextSelection({ from: 6, to: 10 })
      })
      await page.keyboard.press(`${mod}+k`)
      await settle()
      const input = page.locator('[data-slot="rich-text-editor-link"] input')
      assert.equal(await input.evaluate(el => document.activeElement === el), true)
      await page.keyboard.press("Escape")
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-link"]').count(), 0)
      assert.equal(await content.evaluate(el => ({
        focused: document.activeElement === el,
        selected: el.editor.state.doc.textBetween(el.editor.state.selection.from, el.editor.state.selection.to),
      })).then(r => `${r.focused}:${r.selected}`), "true:Docs")

      // Cancel button returns focus and preserves selection.
      await tool("link").click()
      await settle()
      await page.locator('[data-slot="rich-text-editor-link"] [aria-label="Cancel"]').click()
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-link"]').count(), 0)
      assert.equal(await content.evaluate(el => document.activeElement === el), true)

      // Insert valid link, edit URL, remove link.
      await tool("link").click()
      await settle()
      await input.fill("werewolf-ui.dev")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), '<p>Read <a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a> now</p>')
      assert.equal(await content.evaluate(el => document.activeElement === el), true)

      await content.evaluate(el => el.editor.commands.setTextSelection(8))
      await tool("link").click()
      await settle()
      assert.equal(await input.inputValue(), "https://werewolf-ui.dev")
      await input.fill("https://example.com/guide")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), '<p>Read <a rel="noopener noreferrer nofollow" href="https://example.com/guide">Docs</a> now</p>')

      await content.evaluate(el => el.editor.commands.setTextSelection(8))
      await tool("link").click()
      await settle()
      await page.locator('[data-slot="rich-text-editor-link"] [aria-label="Remove link"]').click()
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Read Docs now</p>")

      // Unsafe URL with empty selection (caret only) must be rejected.
      await content.evaluate(el => el.editor.commands.setTextSelection(5))
      await tool("link").click()
      await settle()
      await input.fill("javascript:alert(1)")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-link"]').count(), 1)
      assert.equal(await input.getAttribute("aria-invalid"), "true")
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Read Docs now</p>")
    })

    await check("[rich-text.undo] undo and redo revert and reapply via toolbar, shortcut, and browser Edit menu", { defaultValue: "<p>Start</p>" }, async ({ page, content, tool, settle, mod }) => {
      await content.evaluate(el => el.editor.commands.focus("end"))
      await settle()
      await page.keyboard.type(" more")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start more</p>")

      await tool("undo").click()
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start</p>")
      await tool("redo").click()
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start more</p>")

      await page.keyboard.press(`${mod}+z`)
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start</p>")
      await page.keyboard.press(`${mod}+Shift+z`)
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start more</p>")

      await content.evaluate(el => el.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyUndo" })))
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start</p>")
      await content.evaluate(el => el.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyRedo" })))
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Start more</p>")
    })

    await check("[rich-text.ime] IME composition hides placeholder, suppresses Enter send until commit, and guards link bar Escape/Enter", { placeholder: "Write here", sendOnEnter: true }, async ({ page, content, tool, settle }) => {
      const cdp = await page.context().newCDPSession(page)
      await content.focus()
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-placeholder"]').count(), 1)
      await cdp.send("Input.imeSetComposition", { text: "ă", selectionStart: 1, selectionEnd: 1 })
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-placeholder"]').count(), 0)
      await content.evaluate(el => {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229, bubbles: true, cancelable: true }))
      })
      await settle()
      assert.equal(await page.locator("#sent-count").textContent(), "0")
      await cdp.send("Input.insertText", { text: "ă" })
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getText()), "ă")
      assert.equal(await page.locator("#sent-count").textContent(), "0")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await page.locator("#sent-count").textContent(), "1")

      // Link bar ignores Escape/Enter while composing.
      await tool("link").click()
      await settle()
      const input = page.locator('[data-slot="rich-text-editor-link"] input')
      await input.evaluate(el => {
        el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, keyCode: 229, bubbles: true, cancelable: true }))
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229, bubbles: true, cancelable: true }))
      })
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-link"]').count(), 1)
    })

    await check("[rich-text.list] list creation, Tab/Shift+Tab indent/outdent, and Enter on empty item exits list", { defaultValue: "<p>One</p>" }, async ({ page, content, tool, settle }) => {
      await content.evaluate(el => el.editor.commands.focus("end"))
      await settle()
      await tool("bulletList").click()
      await page.keyboard.press("Enter")
      await page.keyboard.type("Two")
      await page.keyboard.press("Tab")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<ul><li><p>One</p><ul><li><p>Two</p></li></ul></li></ul><p></p>")
      await page.keyboard.press("Shift+Tab")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
      await page.keyboard.press("Enter")
      await page.keyboard.press("Enter")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.isActive("bulletList")), false)
      assert.ok((await content.evaluate(el => el.editor.getHTML())).startsWith("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>"))
    })

    await check("[rich-text.readonly] readOnly leaves content immutable yet readable and selectable", { readOnly: true, defaultValue: "<p>Published text</p>" }, async ({ page, content, settle, mod }) => {
      await content.click()
      await page.keyboard.type("ignored")
      await page.keyboard.press(`${mod}+b`)
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p>Published text</p>")
      const selected = await content.evaluate(el => {
        const range = document.createRange()
        range.selectNodeContents(el.querySelector("p"))
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(range)
        return sel.toString()
      })
      assert.equal(selected, "Published text")
    })

    await check("[rich-text.placeholder] placeholder hides on first input and reappears once cleared back to empty", { placeholder: "Write here" }, async ({ page, content, settle, mod }) => {
      assert.equal(await page.locator('[data-slot="rich-text-editor-placeholder"]').textContent(), "Write here")
      await content.click()
      await page.keyboard.type("Hi")
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-placeholder"]').count(), 0)
      await page.keyboard.press(`${mod}+a`)
      await page.keyboard.press("Backspace")
      await settle()
      assert.equal(await page.locator('[data-slot="rich-text-editor-placeholder"]').textContent(), "Write here")
      assert.equal(await page.evaluate(() => window.scenarioApp.calls.value.at(-1)), "")
    })

    await check("[rich-text.shortcuts] platform primary modifier toggles bold, italic, and undo", { defaultValue: "<p>Hello</p>" }, async ({ page, content, settle, mod }) => {
      await content.evaluate(el => {
        el.focus()
        el.editor.commands.selectAll()
      })
      await page.keyboard.press(`${mod}+b`)
      await page.keyboard.press(`${mod}+i`)
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p><strong><em>Hello</em></strong></p>")
      await page.keyboard.press(`${mod}+z`)
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getHTML()), "<p><strong>Hello</strong></p>")
    })

    await check("[character-count.limit] maxLength rejects overflow and count recovers on deletion", { defaultValue: "<p>Hello</p>", maxLength: 8, showCount: true }, async ({ page, content, settle }) => {
      assert.equal((await page.locator('[data-slot="rich-text-editor-count"]').textContent()).trim(), "5 / 8")
      await content.evaluate(el => el.editor.commands.focus("end"))
      await settle()
      await page.keyboard.type("12345")
      await settle()
      assert.equal(await content.evaluate(el => el.editor.getText()), "Hello123")
      assert.equal((await page.locator('[data-slot="rich-text-editor-count"]').textContent()).trim(), "8 / 8")
      await page.keyboard.press("Backspace")
      await settle()
      assert.equal((await page.locator('[data-slot="rich-text-editor-count"]').textContent()).trim(), "7 / 8")
    })
  }
} finally {
  await browser.stop()
}

if (failed) process.exitCode = 1
