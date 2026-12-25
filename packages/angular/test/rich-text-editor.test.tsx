import { afterEach, beforeAll, describe, expect, test } from "vitest"
import type { Editor } from "@tiptap/core"

import * as RR from "@/registry/werewolf/ui/rich-text-editor"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/angular/ui/field"
import { Label } from "@/registry/werewolf/angular/ui/label"
import { RichTextEditor, type RichTextToolbarItem } from "@/registry/werewolf/angular/ui/rich-text-editor"
import { change, key, show, type, wait } from "./helpers/act"
import { sameOnPage } from "./helpers/from-react"

// jsdom lays nothing out. The editor measures the caret to scroll it into view, so give ranges and elements empty boxes.
beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
  globalThis.PointerEvent ??= MouseEvent as typeof PointerEvent
})

// Both mounted in the browser, with the editor in place. Tooltips and their triggers' own marks are left out, since
// each framework's primitive marks its trigger itself.
const IGNORE = /^(?:data-state|aria-describedby|id|tabindex)$/
const expectSame = (react: React.ReactElement) => sameOnPage(react, { ignore: IGNORE })

describe("RichTextEditor markup", () => {
  test("default toolbar, placeholder", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Notes" placeholder="Write" />)
  })
  test("a short toolbar, rows, count, name", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Bio" rows={3} maxRows={6} maxLength={160} showCount name="bio" toolbar={["bold", "italic", "|", "link"]} defaultValue="<p>Hi</p>" />)
  })
  test("disabled, invalid, labels", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Ghi chú" disabled invalid labels={{ toolbar: "Định dạng", bold: "In đậm" }} className="max-w-lg" />)
  })
  test("read only, no toolbar", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Note" readOnly defaultValue="<p>Done</p>" />)
    await expectSame(<RR.RichTextEditor aria-label="Note" toolbar={false} />)
  })
})

describe("RichTextEditor behavior", () => {
  const all = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
  const slot = (name: string) => all(name)[0] as HTMLElement | undefined
  const tool = (name: string) => document.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!
  const content = () => slot("rich-text-editor-content")!
  const editor = () => (content() as HTMLElement & { editor: Editor }).editor
  const focused = () => (document.activeElement as HTMLElement).dataset["tool"]

  const start = {
    value: "<p>Hello</p>",
    toolbar: ["bold", "italic", "|", "link"] as RichTextToolbarItem[] | false,
    disabled: false,
    readonly: false,
    maxlength: undefined as number | undefined,
    changes: [] as string[],
  }
  type State = typeof start
  let unmount = () => {}
  afterEach(() => {
    unmount()
    document.body.innerHTML = ""
  })
  const open = async (fields: Partial<State> = {}, template = '<ww-rich-text-editor aria-label="Notes" [(value)]="value" (valueChange)="changes.push($event)" [toolbar]="toolbar" [disabled]="disabled" [readonly]="readonly" [maxlength]="maxlength" [showCount]="maxlength !== undefined" />') => {
    const shown = show<State>([RichTextEditor, Field, FieldControl, FieldError, FieldLabel, Label], template, { ...start, changes: [], ...fields })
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
        command(editor())
        await settle()
      },
    }
  }

  test("the editable text is one named, multiline textbox", async () => {
    await open({ value: "" }, '<ww-rich-text-editor id="notes" aria-label="Notes" aria-describedby="hint" placeholder="Write here" required [(value)]="value" />')
    const text = content()
    const read = (names: string[]) => names.map((name) => text.getAttribute(name))
    expect(read(["contenteditable", "role", "aria-multiline", "id", "aria-label"])).toEqual(["true", "textbox", "true", "notes", "Notes"])
    expect(read(["aria-describedby", "aria-required", "aria-placeholder"])).toEqual(["hint", "true", "Write here"])
    expect(document.querySelectorAll("#notes").length).toBe(1)
    expect(slot("rich-text-editor-placeholder")!.getAttribute("aria-hidden")).toBe("true")
  })

  test("the default toolbar has five groups and one tab stop", async () => {
    await open({}, '<ww-rich-text-editor aria-label="Notes" />')
    expect([slot("rich-text-editor-toolbar")!.getAttribute("role"), slot("rich-text-editor-toolbar")!.getAttribute("aria-label")]).toEqual(["toolbar", "Formatting"])
    expect(all("rich-text-editor-tool").map((button) => button.dataset["tool"]).join(" ")).toBe("bold italic underline strike code heading2 heading3 bulletList orderedList blockquote codeBlock link undo redo")
    expect(all("rich-text-editor-separator")).toHaveLength(4)
    expect(all("rich-text-editor-tool").filter((button) => button.tabIndex === 0).map((button) => button.dataset["tool"])).toEqual(["bold"])
    expect(["aria-pressed", "aria-label", "aria-keyshortcuts"].map((name) => tool("bold").getAttribute(name))).toEqual(["false", "Bold", "Control+B"])
    expect(tool("undo").disabled).toBe(true)
  })

  test("arrow keys, Home and End move focus along the toolbar, and Escape goes back to the text", async () => {
    await open()
    tool("bold").focus()
    const press = (name: string) => (key(document.activeElement as HTMLElement, name), focused())
    expect(press("ArrowRight")).toBe("italic")
    expect(press("End")).toBe("link")
    expect(press("ArrowRight")).toBe("bold")
    press("Escape")
    await new Promise((resolve) => requestAnimationFrame(resolve))
    expect(document.activeElement).toBe(content())
  })

  test("a toolbar toggle formats the selection and gives the HTML; an empty document is an empty string", async () => {
    const { state, run, settle } = await open({ toolbar: ["bold", "undo"] })
    await run((editor) => editor.commands.selectAll())
    tool("bold").click()
    await settle()
    expect(state.value).toBe("<p><strong>Hello</strong></p>")
    expect(tool("bold").getAttribute("aria-pressed")).toBe("true")
    expect(tool("undo").disabled).toBe(false)
    await run((editor) => editor.commands.clearContent(true))
    expect(state.value).toBe("")
    expect(tool("bold").getAttribute("aria-pressed")).toBe("false")
  })

  test("a value set by the app replaces the document without reporting it back, and follows each edit", async () => {
    const { state, set, run } = await open()
    await set({ value: "<p>Two</p>" })
    expect(editor().getHTML()).toBe("<p>Two</p>")
    expect(state.changes).toEqual([])
    await run((editor) => editor.chain().focus("end").insertContent("!").run())
    expect(state.value).toBe("<p>Two!</p>")
    await set({ value: null as unknown as string })
    expect(editor().getText()).toBe("")
  })

  test("only the formats in the toolbar survive, and a toolbar change keeps what was typed", async () => {
    const { set, run } = await open({ toolbar: ["bold"], value: "<h2>Title</h2><ul><li><p>Item</p></li></ul><p><em>a</em> <strong>b</strong></p>" })
    expect(editor().getHTML()).not.toMatch(/<h2|<ul|<em/)
    expect(editor().getHTML()).toContain("<strong>b</strong>")
    await run((editor) => editor.chain().focus("end").insertContent(" c").run())
    await set({ toolbar: ["bold", "italic"] })
    expect(tool("italic")).not.toBeNull()
    expect(editor().getText()).toContain("b c")
    expect(all("rich-text-editor-content")).toHaveLength(1)
    await set({ toolbar: false, value: "<h1>A</h1><blockquote><p>B</p></blockquote>" })
    expect(slot("rich-text-editor-toolbar")).toBeUndefined()
    expect(editor().getHTML()).toBe("<h1>A</h1><blockquote><p>B</p></blockquote>")
  })

  test("maxlength refuses edits past the limit, and showCount shows the count", async () => {
    const { run } = await open({ maxlength: 8 })
    const count = () => slot("rich-text-editor-count")!.textContent
    expect(count()).toBe("5 / 8")
    expect(content().getAttribute("aria-describedby")).toBe(slot("rich-text-editor-count")!.id)
    await run((editor) => editor.chain().focus("end").insertContent(" world").run())
    expect(editor().getText()).toBe("Hello")
    await run((editor) => editor.chain().focus("end").insertContent("!!").run())
    expect([editor().getText(), count()]).toEqual(["Hello!!", "7 / 8"])
  })

  test("the link row adds a link, adds https to a bare domain and refuses script addresses", async () => {
    const { state, run, settle } = await open()
    await run((editor) => editor.commands.selectAll())
    tool("link").click()
    await settle()
    const input = slot("rich-text-editor-link")!.querySelector("input")!
    expect(input.getAttribute("aria-label")).toBe("Link address")
    expect(document.activeElement).toBe(input)
    const enter = async (address: string) => {
      type(input, address)
      await settle()
      key(input, "Enter")
      await settle()
    }
    await enter("javascript:alert(1)")
    expect(slot("rich-text-editor-link")).toBeDefined()
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(editor().getHTML()).not.toContain("<a")
    await enter("werewolf-ui.dev")
    expect(slot("rich-text-editor-link")).toBeUndefined()
    expect(state.value).toBe('<p><a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Hello</a></p>')
    tool("link").click()
    await settle()
    key(slot("rich-text-editor-link")!.querySelector("input")!, "Escape")
    await settle()
    expect(slot("rich-text-editor-link")).toBeUndefined()
  })

  test("disabled turns editing and the toolbar off, and readonly hides the toolbar", async () => {
    const { set } = await open({ disabled: true })
    expect(slot("rich-text-editor")!.hasAttribute("data-disabled")).toBe(true)
    expect([content().getAttribute("contenteditable"), content().getAttribute("aria-disabled")]).toEqual(["false", "true"])
    expect(all("rich-text-editor-tool").every((button) => (button as HTMLButtonElement).disabled)).toBe(true)
    await set({ disabled: false, readonly: true })
    expect(slot("rich-text-editor-toolbar")).toBeUndefined()
    expect([content().getAttribute("contenteditable"), content().getAttribute("aria-readonly")]).toEqual(["false", "true"])
    await set({ readonly: false })
    expect(tool("bold").disabled).toBe(false)
  })

  test("name posts the HTML with a plain form", async () => {
    const { run } = await open({}, '<form><ww-rich-text-editor aria-label="Notes" name="body" [(value)]="value" /></form>')
    const posted = () => new FormData(document.querySelector("form")!).get("body")
    expect(posted()).toBe("<p>Hello</p>")
    await run((editor) => editor.commands.setContent("<p>Bye</p>", { emitUpdate: true }))
    expect(posted()).toBe("<p>Bye</p>")
  })

  test("inside a Field, the label names the text and focuses it, and the error describes it and marks it invalid", async () => {
    await open({}, '<div wwField id="summary"><ww-label wwFieldLabel>Summary</ww-label><ww-rich-text-editor wwFieldControl /><ww-field-error>Write a summary.</ww-field-error></div>')
    const text = content()
    const label = document.querySelector("label")!
    expect([text.id, text.getAttribute("aria-labelledby"), text.getAttribute("aria-invalid")]).toEqual(["summary", label.id, "true"])
    expect(slot("rich-text-editor")!.hasAttribute("data-invalid")).toBe(true)
    expect(document.getElementById(text.getAttribute("aria-describedby")!)!.textContent).toContain("Write a summary.")
    label.click()
    await new Promise((resolve) => requestAnimationFrame(resolve))
    expect(document.activeElement).toBe(text)
  })
})
