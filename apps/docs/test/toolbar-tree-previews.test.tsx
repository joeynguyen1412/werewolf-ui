// @vitest-environment jsdom
// The interactive previews on the Toolbar and Tree pages: which props get a control, and what each one changes.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, hasPreview, inactiveControls, previewCode, previewTree, visualEnums, type Values } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import type { ComponentSpec } from "@/lib/spec"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const spec = (name: string) => (SPECS as Record<string, ComponentSpec>)[name]
const values = (name: string, extra: Values = {}) => ({ ...defaultValues(controlsFor(spec(name))), ...extra })
const code = (name: string, extra: Values = {}, lang: "en" | "vi" = "en") => previewCode(previewTree(spec(name), values(name, extra), lang), lang)
const html = (name: string, extra: Values = {}) =>
  renderToStaticMarkup(<>{renderJsx(previewTree(spec(name), values(name, extra)), { components: scopeComponents, values: exampleHandlers })}</>)

describe("Toolbar preview", () => {
  test("has orientation, dir and the history switch; loop has no visible effect and stays in the Props table", () => {
    expect(hasPreview("toolbar")).toBe(true)
    expect(controlsFor(spec("toolbar")).map((c) => c.name)).toEqual(["orientation", "dir", "history"])
    expect(visualEnums(spec("toolbar")).map(([name]) => name)).toEqual(["orientation"])
  })

  test("defaults print a row of marks, a separator and undo and redo", () => {
    const out = code("toolbar")
    expect(out).toContain('<Toolbar aria-label="Text formatting">')
    expect(out).toContain("<ToolbarSeparator />")
    expect(out).toContain('aria-label="Undo"')
    expect(out).not.toContain("orientation=")
    expect(out).toMatch(/import \{[^}]*Toolbar[^}]*\} from "@\/components\/ui\/toolbar"/)
  })

  test("vertical turns the toolbar and its ToggleGroup; dir and history change the code", () => {
    expect(code("toolbar", { orientation: "vertical" }).match(/orientation="vertical"/g)).toHaveLength(2)
    expect(code("toolbar", { dir: "rtl" })).toContain('dir="rtl"')
    const bare = code("toolbar", { history: false })
    expect(bare).not.toContain("ToolbarSeparator")
    expect(bare).not.toContain("Undo")
  })

  test("renders one toolbar whose controls share one Tab stop", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    await act(async () => root.render(<>{renderJsx(previewTree(spec("toolbar"), values("toolbar")), { components: scopeComponents, values: exampleHandlers })}</>))
    const toolbar = container.querySelector('[role="toolbar"]')!
    const buttons = [...toolbar.querySelectorAll("button")]
    expect(buttons).toHaveLength(5)
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1)
    await act(async () => root.unmount())
    container.remove()
  })

  test("the Vietnamese page names the toolbar and its tools in Vietnamese", () => {
    const out = code("toolbar", {}, "vi")
    expect(out).toContain('aria-label="Định dạng văn bản"')
    expect(out).toContain('aria-label="Kiểu chữ"')
    expect(out).toContain('aria-label="Làm lại"')
  })
})

describe("Tree preview", () => {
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

  test("has a control for selectionMode, checkboxes, size, disabled and icons", () => {
    expect(hasPreview("tree")).toBe(true)
    expect(controlsFor(spec("tree")).map((c) => c.name)).toEqual(["selectionMode", "checkboxes", "size", "disabled", "icons"])
    expect(visualEnums(spec("tree")).map(([name]) => name)).toEqual(["selectionMode", "size"])
  })

  test("check boxes take over from selectionMode, so its control turns inactive", () => {
    expect(inactiveControls("tree", values("tree")).has("selectionMode")).toBe(false)
    expect(inactiveControls("tree", values("tree", { checkboxes: true })).has("selectionMode")).toBe(true)
  })

  test("defaults print a named tree with src open and icons; controls print only what differs", () => {
    const out = code("tree")
    expect(out).toContain('<Tree aria-label="Project files" defaultExpanded={["src"]}')
    expect(out).toContain("<IconFolder size={16} />")
    expect(out).not.toContain("selectionMode=")
    expect(code("tree", { selectionMode: "multiple", size: "sm" })).toMatch(/selectionMode="multiple" size="sm"/)
    expect(code("tree", { icons: false })).not.toContain("IconFile")
    expect(code("tree", { checkboxes: true })).toContain("checkboxes")
  })

  test("renders the tree with only src open, and multiple selection is announced", async () => {
    await act(async () => root.render(<>{renderJsx(previewTree(spec("tree"), values("tree", { selectionMode: "multiple" })), { components: scopeComponents, values: exampleHandlers })}</>))
    const tree = container.querySelector('[role="tree"]')!
    expect(tree.getAttribute("aria-multiselectable")).toBe("true")
    expect([...tree.querySelectorAll('[role="treeitem"]')].map((row) => row.getAttribute("aria-level"))).toEqual(["1", "2", "2", "2", "1", "1"])
  })

  test("server markup renders with every control at its default", () => {
    expect(html("tree")).toContain('role="tree"')
    expect(html("tree", { checkboxes: true, disabled: true })).toContain('role="tree"')
  })
})

test("Tabs preview turns the list and forwards activation and loading controls", () => {
  const props = { orientation: "vertical", activationMode: "manual", pending: true, pendingLabel: "Updating" }
  expect(code("tabs", props)).toMatch(/<Tabs [^>]*orientation="vertical"[^>]*activationMode="manual"/)
  expect(html("tabs", props)).toContain('aria-orientation="vertical"')
  expect(html("tabs", props)).toContain('aria-busy="true"')
  expect(html("tabs", props)).toContain("Updating")
})
