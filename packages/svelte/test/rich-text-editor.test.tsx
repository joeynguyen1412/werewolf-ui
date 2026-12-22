import { afterEach, beforeAll, describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"
import type { Editor } from "@tiptap/core"

import * as RR from "@/registry/werewolf/ui/rich-text-editor"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// jsdom lays nothing out. The editor measures the caret to scroll it into view, so give ranges and elements empty boxes.
beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
})

const editorSource = sv(ui("rich-text-editor", "RichTextEditor"), `<RichTextEditor {...p} />`, "let p = $props()")

// Both mounted in the browser, with the editor in place. Tooltips and their triggers' own marks are left out, since
// each framework's primitive marks its trigger itself.
const IGNORE = /^(?:data-state|aria-describedby|id|tabindex)$/
async function expectSame(react: React.ReactElement, props: Record<string, unknown>) {
  await expectClientParity(react, editorSource, { props, ignore: IGNORE })
}

describe("RichTextEditor markup", () => {
  test("default toolbar, placeholder", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Notes" placeholder="Write" />, { "aria-label": "Notes", placeholder: "Write" })
  })
  test("a short toolbar, rows, count, name", async () => {
    const toolbar = ["bold", "italic", "|", "link"] as const
    await expectSame(<RR.RichTextEditor aria-label="Bio" rows={3} maxRows={6} maxLength={160} showCount name="bio" toolbar={[...toolbar]} defaultValue="<p>Hi</p>" />, {
      "aria-label": "Bio",
      rows: 3,
      maxRows: 6,
      maxlength: 160,
      showCount: true,
      name: "bio",
      toolbar: [...toolbar],
      defaultValue: "<p>Hi</p>",
    })
  })
  test("disabled, invalid, labels", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Ghi chú" disabled invalid labels={{ toolbar: "Định dạng", bold: "In đậm" }} className="max-w-lg" />, {
      "aria-label": "Ghi chú",
      disabled: true,
      invalid: true,
      labels: { toolbar: "Định dạng", bold: "In đậm" },
      class: "max-w-lg",
    })
  })
  test("read only, no toolbar", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Note" readOnly defaultValue="<p>Done</p>" />, { "aria-label": "Note", readOnly: true, defaultValue: "<p>Done</p>" })
    await expectSame(<RR.RichTextEditor aria-label="Note" toolbar={false} />, { "aria-label": "Note", toolbar: false })
  })
})

describe("RichTextEditor behavior", () => {
  let destroy: (() => void) | undefined
  let changes: string[] = []
  afterEach(() => {
    destroy?.()
    destroy = undefined
    changes = []
    document.body.innerHTML = ""
  })

  const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)
  const slots = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
  const tool = (name: string) => document.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!
  const content = () => slot("rich-text-editor-content")!
  const editorOf = () => (content() as HTMLElement & { editor: Editor }).editor
  const press = (element: Element, init: KeyboardEventInit) => element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))
  const settle = async () => {
    flushSync()
    await tick()
    await new Promise((resolve) => setTimeout(resolve, 0))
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

  test("the editable text is one named, multiline textbox", async () => {
    await open({ id: "notes", "aria-label": "Notes", "aria-describedby": "hint", placeholder: "Write here", required: true })
    const text = content()
    expect(text.getAttribute("contenteditable")).toBe("true")
    expect(text.getAttribute("role")).toBe("textbox")
    expect(text.getAttribute("aria-multiline")).toBe("true")
    expect(text.id).toBe("notes")
    expect(text.getAttribute("aria-label")).toBe("Notes")
    expect(text.getAttribute("aria-describedby")).toBe("hint")
    expect(text.getAttribute("aria-required")).toBe("true")
    expect(text.getAttribute("aria-placeholder")).toBe("Write here")
    expect(slot("rich-text-editor-placeholder")!.getAttribute("aria-hidden")).toBe("true")
  })

  test("the default toolbar has five groups and one tab stop", async () => {
    await open({ "aria-label": "Notes" })
    const toolbar = slot("rich-text-editor-toolbar")!
    expect(toolbar.getAttribute("role")).toBe("toolbar")
    expect(toolbar.getAttribute("aria-label")).toBe("Formatting")
    expect(slots("rich-text-editor-tool").map((b) => b.dataset.tool)).toEqual([
      "bold", "italic", "underline", "strike", "code", "heading2", "heading3",
      "bulletList", "orderedList", "blockquote", "codeBlock", "link", "undo", "redo",
    ])
    expect(slots("rich-text-editor-separator")).toHaveLength(4)
    expect(slots("rich-text-editor-tool").filter((b) => b.tabIndex === 0).map((b) => b.dataset.tool)).toEqual(["bold"])
    expect(tool("bold").getAttribute("aria-pressed")).toBe("false")
    expect(tool("bold").getAttribute("aria-label")).toBe("Bold")
    expect(tool("bold").getAttribute("aria-keyshortcuts")).toBe("Control+B")
    expect(tool("undo").disabled).toBe(true)
  })

  test("arrow keys, Home and End move focus along the toolbar, and Escape goes back to the text", async () => {
    await open({ "aria-label": "Notes", toolbar: ["bold", "italic", "|", "link"] })
    tool("bold").focus()
    press(document.activeElement!, { key: "ArrowRight" })
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("italic")
    press(document.activeElement!, { key: "End" })
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("link")
    press(document.activeElement!, { key: "ArrowRight" })
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("bold")
    press(document.activeElement!, { key: "Escape" })
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    expect(document.activeElement).toBe(content())
  })

  test("a toolbar toggle formats the selection and reports HTML", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Hello</p>" })
    expect(content().innerHTML).toContain("Hello")
    await run((editor) => editor.commands.selectAll())
    tool("bold").click()
    await settle()
    expect(changes.at(-1)).toBe("<p><strong>Hello</strong></p>")
    expect(tool("bold").getAttribute("aria-pressed")).toBe("true")
    expect(tool("undo").disabled).toBe(false)
  })

  test("an empty document is an empty string", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Hi</p>" })
    await run((editor) => editor.commands.clearContent(true))
    expect(changes.at(-1)).toBe("")
  })

  test("a bound value replaces the document without reporting it back, and follows each edit", async () => {
    const { host } = await open(
      {},
      sv(
        ui("rich-text-editor", "RichTextEditor"),
        `<RichTextEditor aria-label="Notes" bind:value {onValueChange} /><button id="two" onclick={() => (value = "<p>Two</p>")}>two</button><output>{value}</output>`,
        `let { onValueChange } = $props()\nlet value = $state("<p>One</p>")`,
      ),
    )
    expect(editorOf().getHTML()).toBe("<p>One</p>")
    host.querySelector<HTMLButtonElement>("#two")!.click()
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Two</p>")
    expect(changes).toEqual([])
    await run((editor) => editor.chain().focus("end").insertContent("!").run())
    expect(host.querySelector("output")!.textContent).toBe("<p>Two!</p>")
  })

  test("only the formats in the toolbar survive, and a toolbar change keeps what was typed", async () => {
    const { host } = await open(
      {},
      sv(
        ui("rich-text-editor", "RichTextEditor"),
        `<RichTextEditor aria-label="Notes" {toolbar} defaultValue="<h2>Title</h2><ul><li><p>Item</p></li></ul><p><em>a</em> <strong>b</strong></p>" /><button id="more" onclick={() => (toolbar = ["bold", "italic"])}>more</button>`,
        `let toolbar = $state<("bold" | "italic")[]>(["bold"])`,
      ),
    )
    const html = editorOf().getHTML()
    expect(html).not.toMatch(/<h2|<ul|<em/)
    expect(html).toContain("<strong>b</strong>")
    await run((editor) => editor.chain().focus("end").insertContent(" c").run())
    host.querySelector<HTMLButtonElement>("#more")!.click()
    await settle()
    expect(tool("italic")).not.toBeNull()
    expect(editorOf().getText()).toContain("b c")
  })

  test("maxlength refuses edits past the limit, and showCount shows the count", async () => {
    await open({ "aria-label": "Bio", maxlength: 8, showCount: true, defaultValue: "<p>Hello</p>" })
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("5 / 8")
    expect(content().getAttribute("aria-describedby")).toBe(slot("rich-text-editor-count")!.id)
    await run((editor) => editor.chain().focus("end").insertContent(" world").run())
    expect(editorOf().getText()).toBe("Hello")
    await run((editor) => editor.chain().focus("end").insertContent("!!").run())
    expect(editorOf().getText()).toBe("Hello!!")
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("7 / 8")
  })

  test("the link row adds a link, adds https to a bare domain and refuses script addresses", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Docs</p>" })
    await run((editor) => editor.commands.selectAll())
    tool("link").click()
    await settle()
    const row = slot("rich-text-editor-link")!
    const input = row.querySelector("input")!
    expect(input.getAttribute("aria-label")).toBe("Link address")
    expect(document.activeElement).toBe(input)
    const type = async (text: string) => {
      input.value = text
      input.dispatchEvent(new Event("input", { bubbles: true }))
      await settle()
    }
    await type("javascript:alert(1)")
    press(input, { key: "Enter" })
    await settle()
    expect(slot("rich-text-editor-link")).not.toBeNull()
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(editorOf().getHTML()).not.toContain("<a")
    await type("werewolf-ui.dev")
    press(input, { key: "Enter" })
    await settle()
    expect(slot("rich-text-editor-link")).toBeNull()
    expect(changes.at(-1)).toBe('<p><a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a></p>')
  })

  test("Escape in the link row closes it without a change", async () => {
    await open({ "aria-label": "Notes", defaultValue: "<p>Docs</p>" })
    tool("link").click()
    await settle()
    press(slot("rich-text-editor-link")!.querySelector("input")!, { key: "Escape" })
    await settle()
    expect(slot("rich-text-editor-link")).toBeNull()
    expect(editorOf().getHTML()).toBe("<p>Docs</p>")
  })

  test("disabled turns editing and the toolbar off; readOnly hides the toolbar", async () => {
    const { host } = await open(
      {},
      sv(
        ui("rich-text-editor", "RichTextEditor"),
        `<RichTextEditor aria-label="Notes" {disabled} {readOnly} defaultValue="<p>Hi</p>" /><button id="read" onclick={() => ((disabled = false), (readOnly = true))}>read</button>`,
        `let disabled = $state(true)\nlet readOnly = $state(false)`,
      ),
    )
    expect(slot("rich-text-editor")!.hasAttribute("data-disabled")).toBe(true)
    expect(content().getAttribute("contenteditable")).toBe("false")
    expect(content().getAttribute("aria-disabled")).toBe("true")
    expect(slots("rich-text-editor-tool").every((b) => (b as HTMLButtonElement).disabled)).toBe(true)
    host.querySelector<HTMLButtonElement>("#read")!.click()
    await settle()
    expect(slot("rich-text-editor-toolbar")).toBeNull()
    expect(content().getAttribute("contenteditable")).toBe("false")
    expect(content().getAttribute("aria-readonly")).toBe("true")
  })

  test("toolbar false keeps every format", async () => {
    await open({ "aria-label": "Notes", toolbar: false, defaultValue: "<h1>A</h1><blockquote><p>B</p></blockquote>" })
    expect(slot("rich-text-editor-toolbar")).toBeNull()
    expect(editorOf().getHTML()).toBe("<h1>A</h1><blockquote><p>B</p></blockquote>")
  })

  test("name posts the HTML with a plain form", async () => {
    await open({}, sv(ui("rich-text-editor", "RichTextEditor"), `<form><RichTextEditor aria-label="Notes" name="body" defaultValue="<p>Hi</p>" /></form>`))
    expect(new FormData(document.querySelector("form")!).get("body")).toBe("<p>Hi</p>")
    await run((editor) => editor.commands.setContent("<p>Bye</p>", { emitUpdate: true }))
    expect(new FormData(document.querySelector("form")!).get("body")).toBe("<p>Bye</p>")
  })

  test("inside a Field, the label names the text, the error describes it and marks it invalid", async () => {
    await open(
      {},
      sv(
        [ui("rich-text-editor", "RichTextEditor"), ui("field", "Field", "FieldControl", "FieldError", "FieldLabel")],
        `<Field id="summary"><FieldLabel>Summary</FieldLabel><FieldControl>{#snippet child({ props })}<RichTextEditor {...props} />{/snippet}</FieldControl><FieldError>Write a summary.</FieldError></Field>`,
      ),
    )
    const text = content()
    expect(text.id).toBe("summary")
    const label = document.querySelector("label")!
    expect(text.getAttribute("aria-labelledby")).toBe(label.id)
    expect(text.getAttribute("aria-invalid")).toBe("true")
    expect(slot("rich-text-editor")!.hasAttribute("data-invalid")).toBe(true)
    expect(document.getElementById(text.getAttribute("aria-describedby")!)!.textContent).toContain("Write a summary.")
  })
})
