import { afterEach, beforeAll, describe, expect, test, vi } from "vitest"
import { flushSync, tick } from "svelte"
import type { Editor } from "@tiptap/core"

import { mountSvelte, sv, ui } from "./helpers/parity"

beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
})

function pasteHtml(target: HTMLElement, html: string, plain = "") {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, "clipboardData", {
    value: {
      types: ["text/html", "text/plain"],
      getData: (type: string) => (type === "text/html" ? html : type === "text/plain" ? plain : ""),
    },
  })
  target.dispatchEvent(event)
}

const editorSource = sv(ui("rich-text-editor", "RichTextEditor"), `<RichTextEditor {...p} />`, "let p = $props()")

describe("RichTextEditor interactions (Svelte)", () => {
  let destroy: (() => void) | undefined
  let changes: string[] = []

  afterEach(() => {
    vi.useRealTimers()
    destroy?.()
    destroy = undefined
    changes = []
    document.body.innerHTML = ""
  })

  const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)
  const tool = (name: string) => document.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!
  const content = () => slot("rich-text-editor-content")!
  const editorOf = () => (content() as HTMLElement & { editor: Editor }).editor
  const realTimeout = window.setTimeout.bind(window)
  const press = (element: Element, init: KeyboardEventInit) =>
    element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))
  const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const settle = async () => {
    flushSync()
    await tick()
    await new Promise((resolve) => realTimeout(resolve, 0))
    flushSync()
  }
  const open = async (props: Record<string, unknown>, source = editorSource) => {
    const mounted = await mountSvelte(source, { onValueChange: (html: string) => changes.push(html), ...props })
    destroy = mounted.destroy
    await settle()
    return mounted
  }
  const run = async (fn: (editor: Editor) => void) => {
    fn(editorOf())
    await settle()
  }

  test("[rich-text.selection] toolbar formatting applies only to the selected range across formatted nodes and preserves selection", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Hello <strong>bold</strong> world</p>" })
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection({ from: 4, to: 14 })
    })
    tool("italic").click()
    await settle()
    await nextFrame()
    expect(editorOf().getHTML()).toContain("<p>Hel<em>lo </em><strong><em>bold</em></strong><em> wo</em>rld</p>")
    const { from, to } = editorOf().state.selection
    expect(editorOf().state.doc.textBetween(from, to)).toBe("lo bold wo")
    expect(document.activeElement).toBe(content())
  })

  test("[rich-text.caret] controlled rerenders preserve mid-paragraph caret, and switching documents isolates selection and undo history", async () => {
    const { host } = await open(
      {},
      sv(
        ui("rich-text-editor", "RichTextEditor"),
        `<RichTextEditor aria-label="Notes" bind:value {placeholder} {onValueChange} /><button id="hint" onclick={() => (placeholder = "Updated hint")}>hint</button><button id="switch" onclick={() => (value = "<p>Second document</p>")}>switch</button>`,
        `let { onValueChange } = $props()\nlet value = $state("<p>Hello world</p>")\nlet placeholder = $state("First hint")`,
      ),
    )
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection(6)
      editor.commands.insertContent(" there")
    })
    host.querySelector<HTMLButtonElement>("#hint")!.click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Hello there world</p>")
    expect(editorOf().state.selection.from).toBe(12)
    await run((editor) => editor.commands.insertContent("!"))
    expect(editorOf().getHTML()).toBe("<p>Hello there! world</p>")

    await run((editor) => editor.commands.setTextSelection({ from: 2, to: 10 }))
    host.querySelector<HTMLButtonElement>("#switch")!.click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Second document</p>")
    expect(editorOf().state.selection.empty).toBe(true)
    expect(tool("undo").disabled).toBe(true)
    press(content(), { key: "z", ctrlKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Second document</p>")
  })

  test("[rich-text.paste] pasted HTML strips unsupported formatting, scripts, event handlers, and unsafe URLs across save and reopen", async () => {
    await open({ "aria-label": "Notes", toolbar: ["bold", "italic", "|", "link"] })
    const dirty =
      '<h2>Heading</h2><ul><li><p>Item</p></li></ul><p><strong>Keep bold</strong> <em>Keep italic</em> <u>Drop underline</u> <span style="color: red">Span</span> <script>window.__xss=1</script><img src="x" onerror="window.__xss=2"><a href="javascript:alert(1)">BadLink</a> <a href="data:text/html,hi">DataLink</a> <a href="https://example.com" onclick="evil()">GoodLink</a></p>'
    editorOf().commands.focus()
    pasteHtml(content(), dirty, "fallback")
    await settle()
    const saved = changes.at(-1) ?? ""
    expect(saved).toContain("<strong>Keep bold</strong>")
    expect(saved).toContain("<em>Keep italic</em>")
    expect(saved).toContain('href="https://example.com"')
    expect(saved).not.toMatch(/<h2|<ul|<u\b|<script|<img|style=|onclick=|javascript:|data:text\/html/i)
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined()

    destroy?.()
    await open({ "aria-label": "Reopened", toolbar: ["bold", "italic", "|", "link"], value: saved })
    expect(editorOf().getHTML()).toBe(saved)
  })

  test("[rich-text.link] Escape and Cancel return focus and keep selection; lifecycle updates and rejects unsafe schemes even on empty selection", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Read Docs now</p>" })
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection({ from: 6, to: 10 })
    })
    await nextFrame()
    press(content(), { key: "k", ctrlKey: true })
    await settle()
    const input = slot("rich-text-editor-link")!.querySelector("input")!
    expect(document.activeElement).toBe(input)
    press(input, { key: "Escape" })
    await settle()
    await nextFrame()
    expect(slot("rich-text-editor-link")).toBeNull()
    expect(document.activeElement).toBe(content())
    expect(editorOf().state.doc.textBetween(editorOf().state.selection.from, editorOf().state.selection.to)).toBe("Docs")

    tool("link").click()
    await settle()
    slot("rich-text-editor-link")!.querySelector<HTMLButtonElement>('[aria-label="Cancel"]')!.click()
    await settle()
    await nextFrame()
    expect(slot("rich-text-editor-link")).toBeNull()
    expect(document.activeElement).toBe(content())
    expect(editorOf().state.doc.textBetween(editorOf().state.selection.from, editorOf().state.selection.to)).toBe("Docs")

    tool("link").click()
    await settle()
    const typeLink = async (val: string) => {
      const el = slot("rich-text-editor-link")!.querySelector("input")!
      el.value = val
      el.dispatchEvent(new Event("input", { bubbles: true }))
      await settle()
    }
    await typeLink("werewolf-ui.dev")
    press(slot("rich-text-editor-link")!.querySelector("input")!, { key: "Enter" })
    await settle()
    await nextFrame()
    expect(changes.at(-1)).toBe('<p>Read <a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a> now</p>')
    expect(document.activeElement).toBe(content())

    await run((editor) => editor.commands.setTextSelection(8))
    tool("link").click()
    await settle()
    expect(slot("rich-text-editor-link")!.querySelector("input")!.value).toBe("https://werewolf-ui.dev")
    await typeLink("https://example.com/guide")
    press(slot("rich-text-editor-link")!.querySelector("input")!, { key: "Enter" })
    await settle()
    expect(changes.at(-1)).toBe('<p>Read <a rel="noopener noreferrer nofollow" href="https://example.com/guide">Docs</a> now</p>')

    await run((editor) => editor.commands.setTextSelection(8))
    tool("link").click()
    await settle()
    slot("rich-text-editor-link")!.querySelector<HTMLButtonElement>('[aria-label="Remove link"]')!.click()
    await settle()
    expect(changes.at(-1)).toBe("<p>Read Docs now</p>")

    await run((editor) => editor.commands.setTextSelection(5))
    tool("link").click()
    await settle()
    await typeLink("javascript:alert(1)")
    press(slot("rich-text-editor-link")!.querySelector("input")!, { key: "Enter" })
    await settle()
    expect(slot("rich-text-editor-link")).not.toBeNull()
    expect(slot("rich-text-editor-link")!.querySelector("input")!.getAttribute("aria-invalid")).toBe("true")
    expect(editorOf().getHTML()).toBe("<p>Read Docs now</p>")
  })

  test("[rich-text.undo] undo and redo revert and reapply via toolbar, shortcut, and beforeinput history events", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Start</p>" })
    await run((editor) => editor.chain().focus("end").insertContent(" more").run())
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    tool("undo").click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    tool("redo").click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    press(content(), { key: "z", ctrlKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    press(content(), { key: "z", ctrlKey: true, shiftKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    content().dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyUndo" }))
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    content().dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyRedo" }))
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")
  })

  test("[rich-text.ime] IME composition suppresses Enter send and link bar Enter/Escape while hiding placeholder", async () => {
    const { host } = await open(
      {},
      sv(
        ui("rich-text-editor", "RichTextEditor"),
        `<!-- svelte-ignore a11y_no_static_element_interactions -->\n<div onkeydown={(event) => { if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) sent++ }}><RichTextEditor aria-label="Notes" placeholder="Write here" /><output id="sent">{sent}</output></div>`,
        `let sent = $state(0)`,
      ),
    )
    expect(slot("rich-text-editor-placeholder")).not.toBeNull()
    content().focus()
    content().dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
    content().dispatchEvent(new CompositionEvent("compositionupdate", { bubbles: true, data: "ă" }))
    await settle()
    expect(slot("rich-text-editor-placeholder")).toBeNull()
    content().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229, bubbles: true, cancelable: true }))
    await settle()
    expect(host.querySelector("#sent")!.textContent).toBe("0")
    content().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "ă" }))
    content().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: false, bubbles: true, cancelable: true }))
    await settle()
    expect(host.querySelector("#sent")!.textContent).toBe("1")

    tool("link").click()
    await settle()
    const input = slot("rich-text-editor-link")!.querySelector("input")!
    input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
    press(input, { key: "Escape", isComposing: true, keyCode: 229 })
    press(input, { key: "Enter", isComposing: true, keyCode: 229 })
    await settle()
    expect(slot("rich-text-editor-link")).not.toBeNull()
  })

  test("[rich-text.list] list creation, indent/outdent, and Enter on empty item exits list", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>One</p>" })
    await run((editor) => editor.commands.focus("end"))
    tool("bulletList").click()
    await settle()
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p></li></ul>")
    await run((editor) => editor.commands.splitListItem("listItem"))
    await run((editor) => editor.commands.insertContent("Two"))
    press(content(), { key: "Tab" })
    await settle()
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p><ul><li><p>Two</p></li></ul></li></ul>")
    press(content(), { key: "Tab", shiftKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
    await run((editor) => editor.commands.splitListItem("listItem"))
    await run((editor) => editor.commands.liftListItem("listItem"))
    expect(editorOf().isActive("bulletList")).toBe(false)
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
  })

  test("[rich-text.readonly] readOnly and disabled ignore paste and shortcuts while keeping readOnly text accessible", async () => {
    await open({ "aria-label": "Notes", readOnly: true, defaultValue: "<p>Published</p>" })
    pasteHtml(content(), "<p>Injected</p>", "Injected")
    press(content(), { key: "b", ctrlKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Published</p>")
    expect(content().textContent).toBe("Published")

    destroy?.()
    await open({ "aria-label": "Notes", disabled: true, defaultValue: "<p>Locked</p>" })
    pasteHtml(content(), "<p>Injected</p>", "Injected")
    tool("bold").click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Locked</p>")
  })

  test("[rich-text.placeholder] placeholder hides on input and reappears when cleared back to empty", async () => {
    await open({ "aria-label": "Notes", placeholder: "Write here" })
    expect(slot("rich-text-editor-placeholder")!.textContent).toBe("Write here")
    await run((editor) => editor.chain().focus().insertContent("Hi").run())
    expect(slot("rich-text-editor-placeholder")).toBeNull()
    await run((editor) => editor.chain().focus().selectAll().deleteSelection().run())
    expect(slot("rich-text-editor-placeholder")!.textContent).toBe("Write here")
  })

  test("[character-count.limit] count, maxLength rejection, and polite status announcement recover on edit", async () => {
    vi.useFakeTimers()
    await open({ "aria-label": "Bio", maxlength: 12, showCount: true, defaultValue: "<p>Hello</p>" })
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("5 / 12")
    await run((editor) => editor.chain().focus("end").insertContent(" world!!").run())
    expect(editorOf().getText()).toBe("Hello")
    await run((editor) => editor.chain().focus("end").insertContent(" world").run())
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("11 / 12")
    vi.advanceTimersByTime(1000)
    flushSync()
    expect(slot("rich-text-editor-count-status")!.textContent!.trim()).toBe("1 character left")

    await run((editor) => editor.chain().focus().selectAll().deleteSelection().run())
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("0 / 12")
    vi.advanceTimersByTime(1000)
    flushSync()
    expect(slot("rich-text-editor-count-status")!.textContent!.trim()).toBe("")
  })
})
