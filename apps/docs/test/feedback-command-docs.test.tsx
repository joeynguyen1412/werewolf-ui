import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, hasPreview, previewCode, previewTree, type Values } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import { usage } from "@/lib/usage"
import { repoRoot } from "./helpers/tokens"

const COMPONENTS = [
  { name: "alert", category: "Feedback" },
  { name: "kbd", category: "Data display" },
  { name: "toggle", category: "Actions" },
  { name: "toggle-group", category: "Actions" },
  { name: "link", category: "Navigation" },
  { name: "empty-state", category: "Feedback" },
  { name: "command", category: "Overlays" },
]
const registry: { items: { name: string; categories?: string[] }[] } = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")
)
const renderValues = { ...exampleHandlers, open: false, setOpen: () => {} }

function treeFor(name: string, values: Values = {}) {
  const spec = SPECS[name]
  return previewTree(spec, { ...defaultValues(controlsFor(spec)), ...values })
}

function markupFor(name: string, values: Values = {}) {
  return renderToStaticMarkup(<>{renderJsx(treeFor(name, values), { components: scopeComponents, values: renderValues })}</>)
}

describe("feedback and command docs integration", () => {
  test.each(COMPONENTS)("$name has a spec, usage, category, preview and runnable examples", ({ name, category }) => {
    expect(SPECS[name]).toBeDefined()
    expect(registry.items.find((item) => item.name === name)?.categories).toEqual([category])
    expect(usage[name].when.length).toBeGreaterThan(0)
    expect(usage[name].whenNot.length).toBeGreaterThan(0)
    expect(hasPreview(name)).toBe(true)
    expect(markupFor(name).length).toBeGreaterThan(0)
    const controls = controlsFor(SPECS[name]).map((control) => control.name)
    expect(new Set(controls).size).toBe(controls.length)
    for (const example of SPECS[name].examples) {
      const tree = parseJsx(example.code)
      expect(printJsx(parseJsx(printJsx(tree)))).toBe(printJsx(tree))
      expect(renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: renderValues })}</>).length).toBeGreaterThan(0)
    }
  })

  test("dismissible alert copied code includes the dismissal contract", () => {
    const code = previewCode(treeFor("alert", { dismissible: true }))
    expect(code).toContain('dismissLabel="Dismiss notification"')
    expect(code).toContain("onDismiss={dismissAlert}")
    expect(code).toContain("const dismissAlert")
  })

  test("icon-only toggle stays named and multiple toggle-group prints an array", () => {
    expect(markupFor("toggle", { iconOnly: true })).toContain('aria-label="Pin item"')
    expect(previewCode(treeFor("toggle-group", { type: "multiple" }))).toContain('defaultValue={["left"]}')
  })

  test("command preview is inline and declares its action callback", () => {
    const code = previewCode(treeFor("command"))
    expect(code).toContain("<Command label=")
    expect(code).not.toContain("<CommandDialog")
    expect(code).toContain("onSelect={selectCommand}")
    expect(code).toContain("const selectCommand")
    expect(markupFor("command")).toContain('role="combobox"')
  })

  test("accessibility and state-only props do not become invisible panel controls", () => {
    const hidden = {
      alert: ["dismissLabel", "role"],
      toggle: ["pressed", "aria-label"],
      "toggle-group": ["value", "aria-label", "aria-labelledby", "loop"],
      link: ["asChild"],
      command: ["search", "loop", "open", "defaultOpen", "title", "description", "heading", "value", "textValue"],
    }
    for (const [name, props] of Object.entries(hidden)) {
      const controls = controlsFor(SPECS[name]).map((control) => control.name)
      expect(controls.filter((control) => props.includes(control))).toEqual([])
    }
  })
})
