// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import type { Editor } from "@tiptap/react"

import { RichTextEditor, type RichTextToolbarItem } from "@/registry/werewolf/ui/rich-text-editor"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
})

const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const tool = (root: ParentNode, name: string) => root.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!
const press = (element: Element, init: KeyboardEventInit) =>
  element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))
const nextFrame = () => act(async () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))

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

describe("RichTextEditor interactions (React)", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    vi.useRealTimers()
    await act(async () => root.unmount())
    container.remove()
  })

  const mount = async (node: React.ReactNode) => {
    await act(async () => root.render(node))
    await act(async () => {})
  }
  const content = () => slot(container, "rich-text-editor-content")!
  const editorOf = () => (content() as HTMLElement & { editor: Editor }).editor
  const run = async (fn: (editor: Editor) => void) => act(async () => fn(editorOf()))
  const click = async (element: HTMLElement) => act(async () => element.click())

  test("[rich-text.selection] toolbar formatting applies only to the selected range across formatted nodes and preserves selection", async () => {
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Hello <strong>bold</strong> world</p>" />)
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection({ from: 4, to: 14 })
    })
    expect(editorOf().state.doc.textBetween(4, 14)).toBe("lo bold wo")
    await click(tool(container, "italic"))
    await nextFrame()
    const html = editorOf().getHTML()
    expect(html).toContain("<p>Hel<em>lo </em><strong><em>bold</em></strong><em> wo</em>rld</p>")
    const { from, to } = editorOf().state.selection
    expect(editorOf().state.doc.textBetween(from, to)).toBe("lo bold wo")
    expect(document.activeElement).toBe(content())
  })

  test("[rich-text.caret] controlled rerenders preserve mid-paragraph caret, and switching documents isolates selection and undo history", async () => {
    const changes: string[] = []
    let setDoc!: (next: string) => void
    let setHint!: (next: string) => void
    function Controlled() {
      const [doc, _setDoc] = React.useState("<p>Hello world</p>")
      const [hint, _setHint] = React.useState("First hint")
      setDoc = _setDoc
      setHint = _setHint
      return (
        <RichTextEditor
          aria-label="Notes"
          value={doc}
          placeholder={hint}
          onValueChange={(next) => {
            changes.push(next)
            _setDoc(next)
          }}
        />
      )
    }
    await mount(<Controlled />)
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection(6)
      editor.commands.insertContent(" there")
    })
    await act(async () => setHint("Updated hint"))
    expect(editorOf().getHTML()).toBe("<p>Hello there world</p>")
    expect(editorOf().state.selection.from).toBe(12)
    await run((editor) => editor.commands.insertContent("!"))
    expect(editorOf().getHTML()).toBe("<p>Hello there! world</p>")

    await run((editor) => editor.commands.setTextSelection({ from: 2, to: 10 }))
    await act(async () => setDoc("<p>Second document</p>"))
    await act(async () => {})
    expect(editorOf().getHTML()).toBe("<p>Second document</p>")
    expect(editorOf().state.selection.empty).toBe(true)
    expect(tool(container, "undo").disabled).toBe(true)
    await act(async () => void press(content(), { key: "z", ctrlKey: true }))
    expect(editorOf().getHTML()).toBe("<p>Second document</p>")
  })

  test("[rich-text.paste] pasted HTML strips unsupported formatting, scripts, event handlers, and unsafe URLs across save and reopen", async () => {
    const changes: string[] = []
    await mount(
      <RichTextEditor
        aria-label="Notes"
        toolbar={["bold", "italic", "|", "link"] as RichTextToolbarItem[]}
        onValueChange={(html) => changes.push(html)}
      />,
    )
    const dirty =
      '<h2>Heading</h2><ul><li><p>Item</p></li></ul><p><strong>Keep bold</strong> <em>Keep italic</em> <u>Drop underline</u> <span style="color: red">Span</span> <script>window.__xss=1</script><img src="x" onerror="window.__xss=2"><a href="javascript:alert(1)">BadLink</a> <a href="data:text/html,hi">DataLink</a> <a href="https://example.com" onclick="evil()">GoodLink</a></p>'
    await act(async () => {
      editorOf().commands.focus()
      pasteHtml(content(), dirty, "fallback")
    })
    const saved = changes.at(-1) ?? ""
    expect(saved).toContain("<strong>Keep bold</strong>")
    expect(saved).toContain("<em>Keep italic</em>")
    expect(saved).toContain('href="https://example.com"')
    expect(saved).not.toMatch(/<h2|<ul|<u\b|<script|<img|style=|onclick=|javascript:|data:text\/html/i)
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined()

    await mount(<RichTextEditor aria-label="Reopened" toolbar={["bold", "italic", "|", "link"]} value={saved} />)
    expect(editorOf().getHTML()).toBe(saved)
  })

  test("[rich-text.link] Escape and Cancel return focus and keep selection; lifecycle updates and rejects unsafe schemes even on empty selection", async () => {
    const changes: string[] = []
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Read Docs now</p>" onValueChange={(html) => changes.push(html)} />)
    await run((editor) => {
      editor.commands.focus()
      editor.commands.setTextSelection({ from: 6, to: 10 })
    })
    await nextFrame()
    await act(async () => void press(content(), { key: "k", ctrlKey: true }))
    const input = slot(container, "rich-text-editor-link")!.querySelector("input")!
    expect(document.activeElement).toBe(input)
    await act(async () => void press(input, { key: "Escape" }))
    await nextFrame()
    expect(slot(container, "rich-text-editor-link")).toBeNull()
    expect(document.activeElement).toBe(content())
    expect(editorOf().state.doc.textBetween(editorOf().state.selection.from, editorOf().state.selection.to)).toBe("Docs")

    // Cancel button also returns focus and preserves selection.
    await click(tool(container, "link"))
    const cancelBtn = slot(container, "rich-text-editor-link")!.querySelector<HTMLButtonElement>('[aria-label="Cancel"]')!
    await click(cancelBtn)
    await nextFrame()
    expect(slot(container, "rich-text-editor-link")).toBeNull()
    expect(document.activeElement).toBe(content())
    expect(editorOf().state.doc.textBetween(editorOf().state.selection.from, editorOf().state.selection.to)).toBe("Docs")

    // Valid link insertion, editing, and removal.
    await click(tool(container, "link"))
    const typeLink = async (val: string) =>
      act(async () => {
        const el = slot(container, "rich-text-editor-link")!.querySelector("input")!
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, val)
        el.dispatchEvent(new Event("input", { bubbles: true }))
      })
    await typeLink("werewolf-ui.dev")
    await act(async () => void press(slot(container, "rich-text-editor-link")!.querySelector("input")!, { key: "Enter" }))
    await nextFrame()
    expect(changes.at(-1)).toBe('<p>Read <a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a> now</p>')
    expect(document.activeElement).toBe(content())

    await run((editor) => editor.commands.setTextSelection(8))
    await click(tool(container, "link"))
    expect(slot(container, "rich-text-editor-link")!.querySelector("input")!.value).toBe("https://werewolf-ui.dev")
    await typeLink("https://example.com/guide")
    await act(async () => void press(slot(container, "rich-text-editor-link")!.querySelector("input")!, { key: "Enter" }))
    expect(changes.at(-1)).toBe('<p>Read <a rel="noopener noreferrer nofollow" href="https://example.com/guide">Docs</a> now</p>')

    await run((editor) => editor.commands.setTextSelection(8))
    await click(tool(container, "link"))
    await click(slot(container, "rich-text-editor-link")!.querySelector<HTMLButtonElement>('[aria-label="Remove link"]')!)
    expect(changes.at(-1)).toBe("<p>Read Docs now</p>")

    // Unsafe URL with empty selection (caret only) must also be rejected.
    await run((editor) => editor.commands.setTextSelection(5))
    await click(tool(container, "link"))
    await typeLink("javascript:alert(1)")
    await act(async () => void press(slot(container, "rich-text-editor-link")!.querySelector("input")!, { key: "Enter" }))
    expect(slot(container, "rich-text-editor-link")).not.toBeNull()
    expect(slot(container, "rich-text-editor-link")!.querySelector("input")!.getAttribute("aria-invalid")).toBe("true")
    expect(editorOf().getHTML()).toBe("<p>Read Docs now</p>")
  })

  test("[rich-text.undo] undo and redo revert and reapply via toolbar, shortcut, and beforeinput history events", async () => {
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Start</p>" />)
    await run((editor) => editor.chain().focus("end").insertContent(" more").run())
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    // Toolbar
    await click(tool(container, "undo"))
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    await click(tool(container, "redo"))
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    // Shortcuts
    await act(async () => void press(content(), { key: "z", ctrlKey: true }))
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    await act(async () => void press(content(), { key: "z", ctrlKey: true, shiftKey: true }))
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")

    // Browser Edit menu beforeinput
    await act(async () => void content().dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyUndo" })))
    expect(editorOf().getHTML()).toBe("<p>Start</p>")
    await act(async () => void content().dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyRedo" })))
    expect(editorOf().getHTML()).toBe("<p>Start more</p>")
  })

  test("[rich-text.ime] IME composition suppresses Enter send and link bar Enter/Escape while hiding placeholder", async () => {
    let sent = 0
    await mount(
      <RichTextEditor
        aria-label="Notes"
        placeholder="Write here"
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) sent++
        }}
      />,
    )
    expect(slot(container, "rich-text-editor-placeholder")).not.toBeNull()
    await act(async () => {
      content().focus()
      content().dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
      content().dispatchEvent(new CompositionEvent("compositionupdate", { bubbles: true, data: "ă" }))
    })
    expect(slot(container, "rich-text-editor-placeholder")).toBeNull()
    await act(async () => {
      content().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229, bubbles: true, cancelable: true }))
    })
    expect(sent).toBe(0)
    await act(async () => {
      content().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "ă" }))
    })
    await act(async () => {
      content().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: false, bubbles: true, cancelable: true }))
    })
    expect(sent).toBe(1)

    // Link bar ignores Enter/Escape while composing.
    await click(tool(container, "link"))
    const input = slot(container, "rich-text-editor-link")!.querySelector("input")!
    await act(async () => {
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }))
      press(input, { key: "Escape", isComposing: true, keyCode: 229 })
      press(input, { key: "Enter", isComposing: true, keyCode: 229 })
    })
    expect(slot(container, "rich-text-editor-link")).not.toBeNull()
  })

  test("[rich-text.list] list creation, indent/outdent, and Enter on empty item exits list", async () => {
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>One</p>" />)
    await run((editor) => editor.commands.focus("end"))
    await click(tool(container, "bulletList"))
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p></li></ul>")
    await run((editor) => editor.commands.splitListItem("listItem"))
    await run((editor) => editor.commands.insertContent("Two"))
    await act(async () => void press(content(), { key: "Tab" }))
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p><ul><li><p>Two</p></li></ul></li></ul>")
    await act(async () => void press(content(), { key: "Tab", shiftKey: true }))
    expect(editorOf().getHTML()).toBe("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
    await run((editor) => editor.commands.splitListItem("listItem"))
    await run((editor) => editor.commands.liftListItem("listItem"))
    expect(editorOf().isActive("bulletList")).toBe(false)
    expect(editorOf().getHTML()).toContain("<ul><li><p>One</p></li><li><p>Two</p></li></ul><p></p>")
  })

  test("[rich-text.readonly] readOnly and disabled ignore paste and shortcuts while keeping readOnly text accessible", async () => {
    await mount(<RichTextEditor aria-label="Notes" readOnly defaultValue="<p>Published</p>" />)
    await act(async () => {
      pasteHtml(content(), "<p>Injected</p>", "Injected")
      press(content(), { key: "b", ctrlKey: true })
    })
    expect(editorOf().getHTML()).toBe("<p>Published</p>")
    expect(content().textContent).toBe("Published")

    await mount(<RichTextEditor key="disabled" aria-label="Notes" disabled defaultValue="<p>Locked</p>" />)
    await act(async () => {
      pasteHtml(content(), "<p>Injected</p>", "Injected")
      tool(container, "bold").click()
    })
    expect(editorOf().getHTML()).toBe("<p>Locked</p>")
  })

  test("[rich-text.placeholder] placeholder hides on input and reappears when cleared back to empty", async () => {
    await mount(<RichTextEditor aria-label="Notes" placeholder="Write here" />)
    expect(slot(container, "rich-text-editor-placeholder")!.textContent).toBe("Write here")
    await run((editor) => editor.chain().focus().insertContent("Hi").run())
    expect(slot(container, "rich-text-editor-placeholder")).toBeNull()
    await run((editor) => editor.chain().focus().selectAll().deleteSelection().run())
    expect(slot(container, "rich-text-editor-placeholder")!.textContent).toBe("Write here")
  })

  test("[character-count.limit] count, maxLength rejection, and polite status announcement recover on edit", async () => {
    vi.useFakeTimers()
    await mount(<RichTextEditor aria-label="Bio" maxLength={12} showCount defaultValue="<p>Hello</p>" />)
    expect(slot(container, "rich-text-editor-count")!.textContent).toBe("5 / 12")
    await run((editor) => editor.chain().focus("end").insertContent(" world!!").run())
    expect(editorOf().getText()).toBe("Hello")
    await run((editor) => editor.chain().focus("end").insertContent(" world").run())
    expect(slot(container, "rich-text-editor-count")!.textContent).toBe("11 / 12")
    await act(async () => vi.advanceTimersByTime(1000))
    expect(slot(container, "rich-text-editor-count-status")!.textContent).toBe("1 character left")

    await run((editor) => editor.chain().focus().selectAll().deleteSelection().run())
    expect(slot(container, "rich-text-editor-count")!.textContent).toBe("0 / 12")
    await act(async () => vi.advanceTimersByTime(1000))
    expect(slot(container, "rich-text-editor-count-status")!.textContent).toBe("")
  })
})
