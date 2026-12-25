import { afterEach, beforeAll, describe, expect, test } from "vitest"
import { defineComponent, h, nextTick } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"
import type { Editor } from "@tiptap/vue-3"

import * as RR from "@/registry/werewolf/ui/rich-text-editor"
import * as VR from "@/registry/werewolf/vue/ui/rich-text-editor"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/vue/ui/field"
import { dom, reactHtml, vueHtml } from "./helpers/parity"

// jsdom lays nothing out. The editor measures the caret to scroll it into view, so give ranges and elements empty boxes.
beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
})

// Before the editor mounts, both render the field box with room for the text. The whole tree is compared, with the id
// each framework makes written as ID; tooltips are left out, since each framework's primitive marks its trigger itself.
function canonical(html: string): string {
  const host = dom(html)
  const id = host.querySelector("[data-slot=rich-text-editor-toolbar]")?.id.replace(/_toolbar$/, "")
  const walk = (node: Element): string => {
    const attrs = [...node.attributes]
      .filter((a) => !/^(?:data-state|data-grace-area-trigger|aria-describedby)$/.test(a.name) || node.closest("[data-slot=rich-text-editor-tool]") === null)
      .map((a) => (a.name === "class" ? `class="${[...node.classList].sort().join(" ")}"` : a.name === "style" ? `style="${a.value.replace(/;\s*$/, "")}"` : `${a.name}="${a.value}"`))
      .sort()
    const children = [...node.childNodes]
      .map((child) => (child.nodeType === 1 ? walk(child as Element) : child.nodeType === 3 ? child.textContent!.trim() : ""))
      .filter(Boolean)
    return `<${node.tagName.toLowerCase()} ${attrs.join(" ")}>${children.join("")}</${node.tagName.toLowerCase()}>`
  }
  const out = [...host.children].map(walk).join("\n")
  return id ? out.split(id).join("ID") : out
}

async function expectSame(react: React.ReactElement, props: Record<string, unknown>) {
  const a = canonical(reactHtml(react))
  const b = canonical(await vueHtml(VR.RichTextEditor, props))
  expect(b.split("><").join(">\n<")).toBe(a.split("><").join(">\n<"))
}

describe("RichTextEditor markup", () => {
  test("default toolbar, placeholder", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Notes" placeholder="Write" />, { ariaLabel: "Notes", placeholder: "Write" })
  })
  test("a short toolbar, rows, count, name", async () => {
    const toolbar = ["bold", "italic", "|", "link"] as const
    await expectSame(<RR.RichTextEditor aria-label="Bio" rows={3} maxRows={6} maxLength={160} showCount name="bio" toolbar={[...toolbar]} defaultValue="<p>Hi</p>" />, {
      ariaLabel: "Bio",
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
      ariaLabel: "Ghi chú",
      disabled: true,
      invalid: true,
      labels: { toolbar: "Định dạng", bold: "In đậm" },
      class: "max-w-lg",
    })
  })
  test("read only, no toolbar", async () => {
    await expectSame(<RR.RichTextEditor aria-label="Note" readOnly defaultValue="<p>Done</p>" />, { ariaLabel: "Note", readOnly: true, defaultValue: "<p>Done</p>" })
    await expectSame(<RR.RichTextEditor aria-label="Note" toolbar={false} />, { ariaLabel: "Note", toolbar: false })
  })
})

describe("RichTextEditor behavior", () => {
  let wrapper: VueWrapper | undefined
  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ""
  })

  const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)
  const slots = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
  const tool = (name: string) => document.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!
  const content = () => slot("rich-text-editor-content")!
  const editorOf = () => (content() as HTMLElement & { editor: Editor }).editor
  const press = (element: Element, init: KeyboardEventInit) => element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))
  const settle = async () => {
    await flushPromises()
    await nextTick()
  }
  const open = async (props: Record<string, unknown>) => {
    wrapper = mount(VR.RichTextEditor, { props, attachTo: document.body })
    await settle()
    return wrapper
  }
  const run = async (fn: (editor: Editor) => void) => {
    fn(editorOf())
    await settle()
  }
  const lastValue = () => wrapper!.emitted("update:value")?.at(-1)?.[0]

  test("the editable text is one named, multiline textbox", async () => {
    await open({ id: "notes", ariaLabel: "Notes", ariaDescribedby: "hint", placeholder: "Write here", required: true })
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
    await open({ ariaLabel: "Notes" })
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
    await open({ ariaLabel: "Notes", toolbar: ["bold", "italic", "|", "link"] })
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
    await open({ ariaLabel: "Notes", defaultValue: "<p>Hello</p>" })
    expect(content().innerHTML).toContain("Hello")
    await run((editor) => editor.commands.selectAll())
    tool("bold").click()
    await settle()
    expect(lastValue()).toBe("<p><strong>Hello</strong></p>")
    expect(tool("bold").getAttribute("aria-pressed")).toBe("true")
    expect(tool("bold").dataset.state).toBe("on")
    expect(tool("italic").dataset.state).toBe("off")
    expect(tool("undo").disabled).toBe(false)
  })

  test("an empty document is an empty string", async () => {
    await open({ ariaLabel: "Notes", defaultValue: "<p>Hi</p>" })
    await run((editor) => editor.commands.clearContent(true))
    expect(lastValue()).toBe("")
  })

  test("a bound value replaces the document without emitting it back", async () => {
    await open({ ariaLabel: "Notes", value: "<p>One</p>" })
    await wrapper!.setProps({ value: "<p>Two</p>" })
    await settle()
    expect(editorOf().getHTML()).toBe("<p>Two</p>")
    expect(wrapper!.emitted("update:value")).toBeUndefined()
  })

  test("only the formats in the toolbar survive, and a toolbar change keeps what was typed", async () => {
    await open({ ariaLabel: "Notes", toolbar: ["bold"], defaultValue: "<h2>Title</h2><ul><li><p>Item</p></li></ul><p><em>a</em> <strong>b</strong></p>" })
    const html = editorOf().getHTML()
    expect(html).not.toMatch(/<h2|<ul|<em/)
    expect(html).toContain("<strong>b</strong>")
    await run((editor) => editor.chain().focus("end").insertContent(" c").run())
    await wrapper!.setProps({ toolbar: ["bold", "italic"] })
    await settle()
    expect(tool("italic")).not.toBeNull()
    expect(editorOf().getText()).toContain("b c")
  })

  test("maxlength refuses edits past the limit, and showCount shows the count", async () => {
    await open({ ariaLabel: "Bio", maxlength: 8, showCount: true, defaultValue: "<p>Hello</p>" })
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("5 / 8")
    expect(content().getAttribute("aria-describedby")).toBe(slot("rich-text-editor-count")!.id)
    await run((editor) => editor.chain().focus("end").insertContent(" world").run())
    expect(editorOf().getText()).toBe("Hello")
    await run((editor) => editor.chain().focus("end").insertContent("!!").run())
    expect(editorOf().getText()).toBe("Hello!!")
    expect(slot("rich-text-editor-count")!.textContent!.trim()).toBe("7 / 8")
  })

  test("the link row adds a link, adds https to a bare domain and refuses script addresses", async () => {
    await open({ ariaLabel: "Notes", defaultValue: "<p>Docs</p>" })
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
    expect(lastValue()).toBe('<p><a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a></p>')
  })

  test("Escape in the link row closes it without a change", async () => {
    await open({ ariaLabel: "Notes", defaultValue: "<p>Docs</p>" })
    tool("link").click()
    await settle()
    press(slot("rich-text-editor-link")!.querySelector("input")!, { key: "Escape" })
    await settle()
    expect(slot("rich-text-editor-link")).toBeNull()
    expect(editorOf().getHTML()).toBe("<p>Docs</p>")
  })

  test("disabled turns editing and the toolbar off; readOnly hides the toolbar", async () => {
    await open({ ariaLabel: "Notes", disabled: true, defaultValue: "<p>Hi</p>" })
    expect(slot("rich-text-editor")!.hasAttribute("data-disabled")).toBe(true)
    expect(content().getAttribute("contenteditable")).toBe("false")
    expect(content().getAttribute("aria-disabled")).toBe("true")
    expect(slots("rich-text-editor-tool").every((b) => (b as HTMLButtonElement).disabled)).toBe(true)
    await wrapper!.setProps({ disabled: false, readOnly: true })
    await settle()
    expect(slot("rich-text-editor-toolbar")).toBeNull()
    expect(content().getAttribute("contenteditable")).toBe("false")
    expect(content().getAttribute("aria-readonly")).toBe("true")
  })

  test("toolbar false keeps every format", async () => {
    await open({ ariaLabel: "Notes", toolbar: false, defaultValue: "<h1>A</h1><blockquote><p>B</p></blockquote>" })
    expect(slot("rich-text-editor-toolbar")).toBeNull()
    expect(editorOf().getHTML()).toBe("<h1>A</h1><blockquote><p>B</p></blockquote>")
  })

  test("name posts the HTML with a plain form", async () => {
    const Form = defineComponent(() => () => h("form", [h(VR.RichTextEditor, { ariaLabel: "Notes", name: "body", defaultValue: "<p>Hi</p>" })]))
    wrapper = mount(Form, { attachTo: document.body })
    await settle()
    expect(new FormData(document.querySelector("form")!).get("body")).toBe("<p>Hi</p>")
    await run((editor) => editor.commands.setContent("<p>Bye</p>", { emitUpdate: true }))
    expect(new FormData(document.querySelector("form")!).get("body")).toBe("<p>Bye</p>")
  })

  test("inside a Field, the label names the text, the error describes it and marks it invalid", async () => {
    const Form = defineComponent(
      () => () =>
        h(Field, { id: "summary" }, () => [
          h(FieldLabel, null, () => "Summary"),
          h(FieldControl, null, () => h(VR.RichTextEditor)),
          h(FieldError, null, () => "Write a summary."),
        ]),
    )
    wrapper = mount(Form, { attachTo: document.body })
    await settle()
    const text = content()
    expect(text.id).toBe("summary")
    const label = document.querySelector("label")!
    expect(text.getAttribute("aria-labelledby")).toBe(label.id)
    expect(text.getAttribute("aria-invalid")).toBe("true")
    expect(slot("rich-text-editor")!.hasAttribute("data-invalid")).toBe(true)
    expect(document.getElementById(text.getAttribute("aria-describedby")!)!.textContent).toContain("Write a summary.")
  })
})
