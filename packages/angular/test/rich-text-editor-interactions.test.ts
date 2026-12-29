import { afterEach, beforeAll, describe, expect, test, vi } from "vitest"
import type { Editor } from "@tiptap/core"

import { RichTextEditor, richTextDefaultToolbar, type RichTextToolbarItem } from "@/registry/werewolf/angular/ui/rich-text-editor"
import { change, key, show, type, wait } from "./helpers/act"

beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
  globalThis.PointerEvent ??= MouseEvent as typeof PointerEvent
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

describe("RichTextEditor interactions (Angular)", () => {
  const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)
  const tool = (name: string) => document.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!
  const content = () => slot("rich-text-editor-content")!
  const editorOf = () => (content() as HTMLElement & { editor: Editor }).editor
  const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

  let unmount = () => {}
  afterEach(() => {
    vi.useRealTimers()
    unmount()
    document.body.innerHTML = ""
  })

  const start = {
    value: "",
    placeholder: undefined as string | undefined,
    toolbar: richTextDefaultToolbar as RichTextToolbarItem[] | false,
    disabled: false,
    readonly: false,
    maxlength: undefined as number | undefined,
    showCount: false,
    sent: 0,
    onKeydown(this: { sent: number }, event: KeyboardEvent) {
      if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) this.sent++
    },
  }
  type State = typeof start

  const open = async (
    fields: Partial<State> = {},
    template = '<div (keydown)="onKeydown($event)"><ww-rich-text-editor aria-label="Notes" [(value)]="value" [placeholder]="placeholder" [toolbar]="toolbar" [disabled]="disabled" [readonly]="readonly" [maxlength]="maxlength" [showCount]="showCount" /></div>',
  ) => {
    const shown = show<State>([RichTextEditor], template, { ...start, ...fields })
    unmount = shown.destroy
    const settle = async () => {
      shown.draw()
      await wait(0)
      shown.draw()
    }
    await settle()
    return {
      ...shown,
      settle,
      set: (next: Partial<State>) => (change(shown.fixture, next), settle()),
      run: async (command: (editor: Editor) => unknown) => {
        command(editorOf())
        await settle()
      },
    }
  }

  test("[rich-text.selection] toolbar formatting applies only to the selected range across formatted nodes and preserves selection", async () => {
    const { run, settle } = await open({ value: "<p>Hello <strong>bold</strong> world</p>" })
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
    const { run, set, settle } = await open({ value: "<p>Hello world</p>", placeholder: "First hint" })
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection(6)
      editor.commands.insertContent(" there")
    })
    await set({ placeholder: "Updated hint" })
    expect(editorOf().getHTML()).toBe("<p>Hello there world</p>")
    expect(editorOf().state.selection.from).toBe(12)
    await run((editor) => editor.commands.insertContent("!"))
    expect(editorOf().getHTML()).toBe("<p>Hello there! world</p>")

    await run((editor) => editor.commands.setTextSelection({ from: 2, to: 10 }))
    await set({ value: "<p>Second document</p>" })
    expect(editorOf().getHTML()).toBe("<p>Second document</p>")
    expect(editorOf().state.selection.empty).toBe(true)
    expect(tool("undo").disabled).toBe(true)
    key(content(), "z", { ctrlKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Second document</p>")
  })

  test("[rich-text.paste] pasted HTML strips unsupported formatting, scripts, event handlers, and unsafe URLs across save and reopen", async () => {
    const { state, settle } = await open({ toolbar: ["bold", "italic", "|", "link"] })
    const dirty =
      '<h2>Heading</h2><ul><li><p>Item</p></li></ul><p><strong>Keep bold</strong> <em>Keep italic</em> <u>Drop underline</u> <span style="color: red">Span</span> <script>window.__xss=1</script><img src="x" onerror="window.__xss=2"><a href="javascript:alert(1)">BadLink</a> <a href="data:text/html,hi">DataLink</a> <a href="https://example.com" onclick="evil()">GoodLink</a></p>'
    editorOf().commands.focus()
    pasteHtml(content(), dirty, "fallback")
    await settle()
    const saved = state.value
    expect(saved).toContain("<strong>Keep bold</strong>")
    expect(saved).toContain("<em>Keep italic</em>")
    expect(saved).toContain('href="https://example.com"')
    expect(saved).not.toMatch(/<h2|<ul|<u\b|<script|<img|style=|onclick=|javascript:|data:text\/html/i)
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined()

    unmount()
    await open({ toolbar: ["bold", "italic", "|", "link"], value: saved }, '<ww-rich-text-editor aria-label="Reopened" [(value)]="value" [toolbar]="toolbar" />')
    expect(editorOf().getHTML()).toBe(saved)
  })

  test("[rich-text.link] Escape and Cancel return focus and keep selection; lifecycle updates and rejects unsafe schemes even on empty selection", async () => {
    const { state, run, settle } = await open({ value: "<p>Read Docs now</p>" })
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection({ from: 6, to: 10 })
    })
    await nextFrame()
    key(content(), "k", { ctrlKey: true })
    await settle()
    const input = slot("rich-text-editor-link")!.querySelector("input")!
    expect(document.activeElement).toBe(input)
    key(input, "Escape")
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
    const enter = async (address: string) => {
      type(slot("rich-text-editor-link")!.querySelector("input")!, address)
      await settle()
      key(slot("rich-text-editor-link")!.querySelector("input")!, "Enter")
      await settle()
    }
    await enter("werewolf-ui.dev")
    await nextFrame()
    expect(state.value).toBe('<p>Read <a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a> now</p>')
    expect(document.activeElement).toBe(content())

    await run((editor) => editor.commands.setTextSelection(8))
    tool("link").click()
    await settle()
    expect(slot("rich-text-editor-link")!.querySelector("input")!.value).toBe("https://werewolf-ui.dev")
    await enter("https://example.com/guide")
    expect(state.value).toBe('<p>Read <a rel="noopener noreferrer nofollow" href="https://example.com/guide">Docs</a> now</p>')

    await run((editor) => editor.commands.setTextSelection(8))
    tool("link").click()
    await settle()
    slot("rich-text-editor-link")!.querySelector<HTMLButtonElement>('[aria-label="Remove link"]')!.click()
    await settle()
    expect(state.value).toBe("<p>Read Docs now</p>")

    await run((editor) => editor.commands.setTextSelection(5))
    tool("link").click()
    await settle()
    await enter("javascript:alert(1)")
    expect(slot("rich-text-editor-link")).not.toBeNull()
    expect(slot("rich-text-editor-link")!.querySelector("input")!.getAttribute("aria-invalid")).toBe("true")
    expect(editorOf().getHTML()).toBe("<p>Read Docs now</p>")
  })

  test("[rich-text.undo] undo and redo revert and reapply via toolbar, shortcut, and beforeinput history events", async () => {
    const { run, settle } = await open({ value: "<p>Start</p>" })
    await run((editor) => editor.chain().focus("end").insertContent(" more").run())
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    tool("undo").click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    tool("redo").click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    key(content(), "z", { ctrlKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    key(content(), "z", { ctrlKey: true, shiftKey: true })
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
    const { state, settle } = await open({ placeholder: "Write here" })
    expect(slot("rich-text-editor-placeholder")).not.toBeNull()
    content().focus()
    content().dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
    content().dispatchEvent(new CompositionEvent("compositionupdate", { bubbles: true, data: "ă" }))
    await settle()
    expect(slot("rich-text-editor-placeholder")).toBeNull()
    content().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229, bubbles: true, cancelable: true }))
    await settle()
    expect(state.sent).toBe(0)
    content().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "ă" }))
    content().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: false, bubbles: true, cancelable: true }))
    await settle()
    expect(state.sent).toBe(1)

    tool("link").click()
    await settle()
    const input = slot("rich-text-editor-link")!.querySelector("input")!
    input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
    key(input, "Escape", { isComposing: true, keyCode: 229 })
    key(input, "Enter", { isComposing: true, keyCode: 229 })
    await settle()
    expect(slot("rich-text-editor-link")).not.toBeNull()
  })

  test("[rich-text.list] list creation, indent/outdent, and Enter on empty item exits list", async () => {
    const { run, settle } = await open({ value: "<p>One</p>" })
    await run((editor) => editor.commands.focus("end"))
    tool("bulletList").click()
    await settle()
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p></li></ul>")
    await run((editor) => editor.commands.splitListItem("listItem"))
    await run((editor) => editor.commands.insertContent("Two"))
    key(content(), "Tab")
    await settle()
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p><ul><li><p>Two</p></li></ul></li></ul>")
    key(content(), "Tab", { shiftKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
    await run((editor) => editor.commands.splitListItem("listItem"))
    await run((editor) => editor.commands.liftListItem("listItem"))
    expect(editorOf().isActive("bulletList")).toBe(false)
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
  })

  test("[rich-text.readonly] readOnly and disabled ignore paste and shortcuts while keeping readOnly text accessible", async () => {
    const { set, settle } = await open({ readonly: true, value: "<p>Published</p>" })
    pasteHtml(content(), "<p>Injected</p>", "Injected")
    key(content(), "b", { ctrlKey: true })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Published</p>")
    expect(content().textContent).toBe("Published")

    await set({ readonly: false, disabled: true })
    pasteHtml(content(), "<p>Injected</p>", "Injected")
    tool("bold").click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Published</p>")
  })

  test("[rich-text.placeholder] placeholder hides on input and reappears when cleared back to empty", async () => {
    const { run } = await open({ placeholder: "Write here" })
    expect(slot("rich-text-editor-placeholder")!.textContent).toBe("Write here")
    await run((editor) => editor.chain().focus().insertContent("Hi").run())
    expect(slot("rich-text-editor-placeholder")).toBeNull()
    await run((editor) => editor.chain().focus().selectAll().deleteSelection().run())
    expect(slot("rich-text-editor-placeholder")!.textContent).toBe("Write here")
  })

  test("[character-count.limit] count, maxLength rejection, and polite status announcement recover on edit", async () => {
    vi.useFakeTimers()
    const shown = show<State>(
      [RichTextEditor],
      '<ww-rich-text-editor aria-label="Bio" [(value)]="value" [maxlength]="maxlength" [showCount]="showCount" />',
      { ...start, value: "<p>Hello</p>", maxlength: 12, showCount: true },
    )
    unmount = shown.destroy
    const settle = async () => {
      shown.draw()
      await vi.advanceTimersByTimeAsync(0)
      shown.draw()
    }
    await settle()
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("5 / 12")
    editorOf().chain().focus("end").insertContent(" world!!").run()
    await settle()
    expect(editorOf().getText()).toBe("Hello")
    editorOf().chain().focus("end").insertContent(" world").run()
    await settle()
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("11 / 12")
    await vi.advanceTimersByTimeAsync(1000)
    shown.draw()
    expect(slot("rich-text-editor-count-status")!.textContent!.trim()).toBe("1 character left")

    editorOf().chain().focus().selectAll().deleteSelection().run()
    await settle()
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("0 / 12")
    await vi.advanceTimersByTimeAsync(1000)
    shown.draw()
    expect(slot("rich-text-editor-count-status")!.textContent!.trim()).toBe("")
  })
})
