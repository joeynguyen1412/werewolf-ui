// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import type { Editor } from "@tiptap/react"

import { expectRovingFocus } from "./helpers/keyboard"
import spec from "../../../components/rich-text-editor.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { SPECS } from "@/lib/specs"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { RichTextEditor, type RichTextEditorProps } from "@/registry/werewolf/ui/rich-text-editor"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const editorSpec = spec as ComponentSpec

// jsdom lays nothing out. The editor measures the caret to scroll it into view, so give ranges and elements empty boxes.
beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} }) as DOMRect
  const rects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = rect
  Range.prototype.getClientRects = rects
  Element.prototype.getClientRects = rects
  document.elementFromPoint = () => null
})

const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const slots = (root: ParentNode, name: string) => [...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const tool = (root: ParentNode, name: string) => root.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)
const press = (element: Element, init: KeyboardEventInit) =>
  element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))

describe("RichTextEditor", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const mount = async (node: React.ReactNode) => {
    await act(async () => root.render(node))
    // The editor is created in an effect after the first render.
    await act(async () => {})
  }
  const content = () => slot(container, "rich-text-editor-content")!
  const editorOf = () => (content() as HTMLElement & { editor: Editor }).editor
  const run = async (fn: (editor: Editor) => void) => act(async () => fn(editorOf()))
  const click = async (element: HTMLElement) => act(async () => element.click())

  test("server markup is the field box with room for the text, before the editor mounts", () => {
    const markup = renderToStaticMarkup(<RichTextEditor aria-label="Notes" placeholder="Write" />)
    const out = document.createElement("div")
    out.innerHTML = markup
    const box = slot(out, "rich-text-editor")!
    expect(box.className).toContain("rounded-container")
    expect(box.getAttribute("style")).toContain("--rich-text-min-height:calc(4lh + 2 * var(--spacing-sm))")
    expect(slot(out, "rich-text-editor-placeholder")?.textContent).toBe("Write")
  })

  test("the editable text is one named, multiline textbox", async () => {
    await mount(<RichTextEditor id="notes" aria-label="Notes" aria-describedby="hint" placeholder="Write here" required />)
    const text = content()
    expect(text.getAttribute("contenteditable")).toBe("true")
    expect(text.getAttribute("role")).toBe("textbox")
    expect(text.getAttribute("aria-multiline")).toBe("true")
    expect(text.id).toBe("notes")
    expect(text.getAttribute("aria-label")).toBe("Notes")
    expect(text.getAttribute("aria-describedby")).toBe("hint")
    expect(text.getAttribute("aria-required")).toBe("true")
    expect(text.getAttribute("aria-placeholder")).toBe("Write here")
    expect(slot(container, "rich-text-editor-placeholder")!.getAttribute("aria-hidden")).toBe("true")
  })

  test("shared keyboard behaviors: the toolbar keeps one tab stop and arrows, Home and End wrap through enabled tools", async () => {
    await mount(<RichTextEditor aria-label="Notes" />)
    const toolbar = slot(container, "rich-text-editor-toolbar")!
    await expectRovingFocus(slots(toolbar, "rich-text-editor-tool").filter((b) => !(b as HTMLButtonElement).disabled), { loop: true })
  })

  test("the default toolbar has five groups and one tab stop", async () => {
    await mount(<RichTextEditor aria-label="Notes" />)
    const toolbar = slot(container, "rich-text-editor-toolbar")!
    expect(toolbar.getAttribute("role")).toBe("toolbar")
    expect(toolbar.getAttribute("aria-label")).toBe("Formatting")
    expect(slots(toolbar, "rich-text-editor-tool").map((b) => b.dataset.tool)).toEqual([
      "bold", "italic", "underline", "strike", "code", "heading2", "heading3",
      "bulletList", "orderedList", "blockquote", "codeBlock", "link", "undo", "redo",
    ])
    expect(slots(toolbar, "rich-text-editor-separator")).toHaveLength(4)
    expect(slots(toolbar, "rich-text-editor-tool").filter((b) => b.tabIndex === 0).map((b) => b.dataset.tool)).toEqual(["bold"])
    expect(tool(toolbar, "bold")!.getAttribute("aria-pressed")).toBe("false")
    expect(tool(toolbar, "bold")!.getAttribute("aria-label")).toBe("Bold")
    expect(tool(toolbar, "bold")!.getAttribute("aria-keyshortcuts")).toBe("Control+B")
    // Nothing to undo yet.
    expect(tool(toolbar, "undo")!.disabled).toBe(true)
  })

  test("arrow keys, Home and End move focus along the toolbar", async () => {
    await mount(<RichTextEditor aria-label="Notes" toolbar={["bold", "italic", "|", "link"]} />)
    const toolbar = slot(container, "rich-text-editor-toolbar")!
    await act(async () => tool(toolbar, "bold")!.focus())
    await act(async () => void press(document.activeElement!, { key: "ArrowRight" }))
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("italic")
    await act(async () => void press(document.activeElement!, { key: "End" }))
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("link")
    await act(async () => void press(document.activeElement!, { key: "ArrowRight" }))
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("bold")
    await act(async () => void press(document.activeElement!, { key: "ArrowLeft" }))
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("link")
    expect(tool(toolbar, "link")!.tabIndex).toBe(0)
    expect(tool(toolbar, "bold")!.tabIndex).toBe(-1)
  })

  test("the toolbar is a Toolbar: Escape goes back to the text, and a tool enabled later joins the arrow keys", async () => {
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Hello</p>" toolbar={["bold", "|", "undo"]} />)
    const toolbar = slot(container, "rich-text-editor-toolbar")!
    expect(toolbar.querySelector('[data-slot="rich-text-editor-separator"]')!.getAttribute("role")).toBe("separator")
    // Nothing to undo yet: the arrow keys stay on bold.
    await act(async () => tool(toolbar, "bold")!.focus())
    await act(async () => void press(document.activeElement!, { key: "ArrowRight" }))
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("bold")
    await act(async () => void press(document.activeElement!, { key: "Escape" }))
    // The editor focuses on the next frame.
    await act(async () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
    expect(document.activeElement).toBe(content())
    await run((editor) => editor.commands.selectAll())
    await click(tool(toolbar, "bold")!)
    expect(tool(toolbar, "undo")!.disabled).toBe(false)
    await act(async () => tool(toolbar, "bold")!.focus())
    await act(async () => void press(document.activeElement!, { key: "ArrowRight" }))
    expect((document.activeElement as HTMLElement).dataset.tool).toBe("undo")
    expect(tool(toolbar, "undo")!.tabIndex).toBe(0)
    expect(tool(toolbar, "bold")!.tabIndex).toBe(-1)
  })

  test("a toolbar toggle formats the selection and reports HTML", async () => {
    const onValueChange = vi.fn()
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Hello</p>" onValueChange={onValueChange} />)
    expect(content().innerHTML).toContain("Hello")
    await run((editor) => editor.commands.selectAll())
    await click(tool(container, "bold")!)
    expect(onValueChange).toHaveBeenLastCalledWith("<p><strong>Hello</strong></p>")
    expect(tool(container, "bold")!.getAttribute("aria-pressed")).toBe("true")
    // The pressed look is bound to data-state, which the Tooltip around each tool also writes.
    expect(tool(container, "bold")!.dataset.state).toBe("on")
    expect(tool(container, "italic")!.dataset.state).toBe("off")
    expect(tool(container, "undo")!.disabled).toBe(false)
  })

  test("an empty document is an empty string", async () => {
    const onValueChange = vi.fn()
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Hi</p>" onValueChange={onValueChange} />)
    await run((editor) => editor.commands.clearContent(true))
    expect(onValueChange).toHaveBeenLastCalledWith("")
  })

  test("a controlled value replaces the document without calling back", async () => {
    const onValueChange = vi.fn()
    await mount(<RichTextEditor aria-label="Notes" value="<p>One</p>" onValueChange={onValueChange} />)
    await mount(<RichTextEditor aria-label="Notes" value="<p>Two</p>" onValueChange={onValueChange} />)
    expect(editorOf().getHTML()).toBe("<p>Two</p>")
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test("only the formats in the toolbar survive, even from pasted or given HTML", async () => {
    await mount(
      <RichTextEditor aria-label="Notes" toolbar={["bold"]} defaultValue="<h2>Title</h2><ul><li><p>Item</p></li></ul><p><em>a</em> <strong>b</strong></p>" />
    )
    const html = editorOf().getHTML()
    expect(html).not.toMatch(/<h2|<ul|<em/)
    expect(html).toContain("<strong>b</strong>")
  })

  test("maxLength refuses edits past the limit, and showCount shows the count", async () => {
    await mount(<RichTextEditor aria-label="Bio" maxLength={8} showCount defaultValue="<p>Hello</p>" />)
    expect(slot(container, "rich-text-editor-count")!.textContent).toBe("5 / 8")
    expect(content().getAttribute("aria-describedby")).toBe(slot(container, "rich-text-editor-count")!.id)
    await run((editor) => editor.chain().focus("end").insertContent(" world").run())
    expect(editorOf().getText()).toBe("Hello")
    await run((editor) => editor.chain().focus("end").insertContent("!!").run())
    expect(editorOf().getText()).toBe("Hello!!")
    expect(slot(container, "rich-text-editor-count")!.textContent).toBe("7 / 8")
  })

  test("a value longer than maxLength is never cut", async () => {
    await mount(<RichTextEditor aria-label="Bio" maxLength={3} value="<p>Longer</p>" />)
    await mount(<RichTextEditor aria-label="Bio" maxLength={3} value="<p>Longer still</p>" />)
    expect(editorOf().getText()).toBe("Longer still")
  })

  test("the link row adds a link, adds https to a bare domain and refuses script addresses", async () => {
    const onValueChange = vi.fn()
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Docs</p>" onValueChange={onValueChange} />)
    await run((editor) => editor.commands.selectAll())
    await click(tool(container, "link")!)
    const row = slot(container, "rich-text-editor-link")!
    const input = row.querySelector("input")!
    expect(input.getAttribute("aria-label")).toBe("Link address")
    expect(document.activeElement).toBe(input)

    const type = async (text: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text)
        input.dispatchEvent(new Event("input", { bubbles: true }))
      })
    await type("javascript:alert(1)")
    await act(async () => void press(input, { key: "Enter" }))
    expect(slot(container, "rich-text-editor-link")).not.toBeNull()
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(editorOf().getHTML()).not.toContain("<a")

    await type("werewolf-ui.dev")
    await act(async () => void press(input, { key: "Enter" }))
    expect(slot(container, "rich-text-editor-link")).toBeNull()
    expect(onValueChange).toHaveBeenLastCalledWith(
      '<p><a rel="noopener noreferrer nofollow" href="https://werewolf-ui.dev">Docs</a></p>'
    )
  })

  test("Escape in the link row closes it without a change", async () => {
    await mount(<RichTextEditor aria-label="Notes" defaultValue="<p>Docs</p>" />)
    await click(tool(container, "link")!)
    const input = slot(container, "rich-text-editor-link")!.querySelector("input")!
    await act(async () => void press(input, { key: "Escape" }))
    expect(slot(container, "rich-text-editor-link")).toBeNull()
    expect(editorOf().getHTML()).toBe("<p>Docs</p>")
  })

  test("disabled turns editing and the toolbar off", async () => {
    await mount(<RichTextEditor aria-label="Notes" disabled defaultValue="<p>Hi</p>" />)
    expect(slot(container, "rich-text-editor")!.hasAttribute("data-disabled")).toBe(true)
    expect(content().getAttribute("contenteditable")).toBe("false")
    expect(content().getAttribute("aria-disabled")).toBe("true")
    expect(slots(container, "rich-text-editor-tool").every((b) => (b as HTMLButtonElement).disabled)).toBe(true)
  })

  test("readOnly hides the toolbar and keeps the text", async () => {
    await mount(<RichTextEditor aria-label="Notes" readOnly defaultValue="<p>Hi</p>" />)
    expect(slot(container, "rich-text-editor-toolbar")).toBeNull()
    expect(content().getAttribute("contenteditable")).toBe("false")
    expect(content().getAttribute("aria-readonly")).toBe("true")
    expect(content().textContent).toBe("Hi")
  })

  test("toolbar={false} hides the toolbar and keeps every format", async () => {
    await mount(<RichTextEditor aria-label="Notes" toolbar={false} defaultValue="<h1>A</h1><blockquote><p>B</p></blockquote>" />)
    expect(slot(container, "rich-text-editor-toolbar")).toBeNull()
    expect(editorOf().getHTML()).toBe("<h1>A</h1><blockquote><p>B</p></blockquote>")
  })

  test("name posts the HTML with a plain form", async () => {
    await mount(
      <form>
        <RichTextEditor aria-label="Notes" name="body" defaultValue="<p>Hi</p>" />
      </form>
    )
    expect(new FormData(container.querySelector("form")!).get("body")).toBe("<p>Hi</p>")
    await run((editor) => editor.commands.setContent("<p>Bye</p>", { emitUpdate: true }))
    expect(new FormData(container.querySelector("form")!).get("body")).toBe("<p>Bye</p>")
  })

  test("inside a Field, the label names the text, the error describes it and marks it invalid", async () => {
    await mount(
      <Field id="summary">
        <FieldLabel>Summary</FieldLabel>
        <FieldControl>
          <RichTextEditor />
        </FieldControl>
        <FieldError>Write a summary.</FieldError>
      </Field>
    )
    const text = content()
    expect(text.id).toBe("summary")
    const label = container.querySelector("label")!
    expect(text.getAttribute("aria-labelledby")).toBe(label.id)
    expect(text.getAttribute("aria-invalid")).toBe("true")
    expect(slot(container, "rich-text-editor")!.hasAttribute("data-invalid")).toBe(true)
    expect(document.getElementById(text.getAttribute("aria-describedby")!)!.textContent).toContain("Write a summary.")
  })

  test("labels translate the toolbar and its buttons", async () => {
    await mount(<RichTextEditor aria-label="Ghi chú" labels={{ toolbar: "Định dạng", bold: "In đậm" }} />)
    expect(slot(container, "rich-text-editor-toolbar")!.getAttribute("aria-label")).toBe("Định dạng")
    expect(tool(container, "bold")!.getAttribute("aria-label")).toBe("In đậm")
  })

  test("every token binding in the spec is a class on its part", async () => {
    await mount(<RichTextEditor aria-label="Notes" placeholder="Write" showCount />)
    await click(tool(container, "link")!)
    const parts: Record<string, string> = {
      root: "rich-text-editor",
      header: "rich-text-editor-toolbar",
      separator: "rich-text-editor-separator",
      row: "rich-text-editor-link",
      content: "rich-text-editor-content",
      hint: "rich-text-editor-placeholder",
      count: "rich-text-editor-count",
    }
    for (const binding of bindingsFor(editorSpec, {})) {
      expect(slot(container, parts[binding.part])?.classList.contains(binding.className), `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, async () => {
      await mount(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(slots(container, "rich-text-editor").length).toBeGreaterThan(0)
      expect(slots(container, "rich-text-editor-content").length).toBe(slots(container, "rich-text-editor").length)
      expect(container.innerHTML).not.toContain("undefined")
    })
  }
})

// Types: the toolbar takes tool names and "|" only.
const typed: RichTextEditorProps = { toolbar: ["bold", "|", "link"] }
// @ts-expect-error not a tool
const wrong: RichTextEditorProps = { toolbar: ["bigger"] }
void typed
void wrong

describe("install command on component pages", () => {
  test("a component newer than the published CLI installs from its registry URL, the rest through add", async () => {
    const { CLI_CATALOG, installCommand } = await import("@/lib/docs/release")
    const { componentDocFor } = await import("@/lib/docs/reference")
    for (const name of ["button", "rich-text-editor"]) {
      const expected = CLI_CATALOG.includes(name)
        ? `npx werewolf-ui add ${name}`
        : `npx werewolf-ui add https://www.werewolf-ui.dev/r/${name}.json`
      expect(installCommand(name)).toBe(expected)
      const doc = componentDocFor(SPECS[name], "en")
      const install = doc.sections.find((section) => section.id === "install")!
      expect(JSON.stringify(install.blocks)).toContain(expected)
    }
  })
})
