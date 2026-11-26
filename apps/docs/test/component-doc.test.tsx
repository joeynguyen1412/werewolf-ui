// @vitest-environment jsdom
import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { sectionsFor, variantId } from "@/lib/doc-sections"
import { controlsFor, hasPreview, isCompactEnum, optionLabel, visualEnums } from "@/lib/previews"
import { usage } from "@/lib/usage"
import { belongsToOtherType } from "@/lib/chart-docs"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const dir = path.join(repoRoot, "components")
const specs = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".spec.json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as ComponentSpec)

const outline = (spec: ComponentSpec) => sectionsFor(spec).flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)])

// The same escaping React applies to text children in server markup.
const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c])

describe.each(specs.map((s) => [s.name, s] as const))("%s page", (_name, spec) => {
  const markup = renderToStaticMarkup(<ComponentDoc spec={spec} />)
  const page = document.createElement("div")
  page.innerHTML = markup

  test("every documentation h2 and h3 appears in the outline, in order", () => {
    const headings = [...page.querySelectorAll("h2[data-doc-heading], h3[data-doc-heading]")]
    expect(headings.map((heading) => heading.id)).toEqual(outline(spec))
  })

  test("titles within section demos name their own sections", () => {
    const demos = page.querySelectorAll('section[data-slot="alert"], section[data-slot="empty-state"]')
    for (const demo of demos) {
      const titleId = demo.getAttribute("aria-labelledby")
      expect(titleId).toBeTruthy()
      const title = demo.querySelector("h3")
      expect(title?.id).toBe(titleId)
      expect(title?.textContent).toBeTruthy()
      expect(outline(spec)).not.toContain(titleId)
    }
  })

  test("On this page links to every outline item", () => {
    const nav = markup.match(/<nav aria-label="On this page"[\s\S]*?<\/nav>/)?.[0] ?? ""
    for (const id of outline(spec)) expect(nav).toContain(`href="#${id}"`)
  })

  test("ids are unique", () => {
    const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  test("shows the usage copy", () => {
    for (const line of [...usage[spec.name].when, ...usage[spec.name].whenNot]) {
      expect(markup).toContain(escapeHtml(line))
    }
  })

  test("variants show every value of every visual enum, labelled", () => {
    for (const [prop, p] of visualEnums(spec)) {
      const section = page.querySelector(`section[aria-labelledby="${variantId(prop)}"]`)
      expect(section, prop).not.toBeNull()
      const group = section?.innerHTML ?? ""
      for (const value of p.values!) expect(group, `${prop}=${value}`).toContain(`>${value}</span>`)
      // A coded value also shows its human label (weekStartsOn 1 is Monday).
      for (const value of p.values!) {
        const label = optionLabel(spec.name, prop, value)
        if (label) expect(group, `${prop}=${value}`).toContain(`>${label}</span>`)
      }
    }
  })

  test("the values of one enum share one preview cell, so they compare side by side", () => {
    for (const [prop] of visualEnums(spec)) {
      const section = page.querySelector(`section[aria-labelledby="${variantId(prop)}"]`)
      expect(section, prop).not.toBeNull()
      const group = section?.innerHTML ?? ""
      expect(group.match(/bg-background-page/g), prop).toHaveLength(1)
    }
  })

  test("the preview, every example and every variant is one cell: Preview and Code tabs, one Copy on the tab row", () => {
    // Each cell's tab list is named by the heading above it.
    const cells = sectionsFor(spec).flatMap((s) =>
      s.id === "preview" ? [s.id] : s.id === "examples" || s.id === "variants" ? (s.children ?? []).map((c) => c.id) : []
    )
    for (const id of cells) {
      const start = markup.search(new RegExp(`<div(?=[^>]*role="tablist")(?=[^>]*aria-labelledby="${id}")[^>]*>`))
      expect(start, id).toBeGreaterThan(-1)
      // From the cell's tab list to its first panel: the tab row. Copy is on it, outside the panels, so both tabs
      // show it. The code panel must not draw a second copy of its own.
      const row = markup.slice(start, markup.indexOf('role="tabpanel"', start))
      const tabs = [...row.matchAll(/<button[^>]*role="tab"[^>]*>([^<]*)<\/button>/g)].map((m) => m[1])
      expect(tabs, id).toEqual(["Preview", "Code"])
      expect(row, id).toContain("Copy</button>")
      // The cell root, two divs above the tab list (row div in between), clips the sunken code panel
      // to the rounded corners.
      const rowStart = markup.slice(0, start).lastIndexOf("<div")
      const cellStart = markup.slice(0, rowStart).lastIndexOf("<div")
      expect(markup.slice(cellStart, rowStart), id).toContain("overflow-hidden")
    }
  })

  test("each cell carries exactly one copy button, on its tab row", () => {
    const count = (markup.match(/Copy<\/button>/g) ?? []).length
    const cells = sectionsFor(spec).flatMap((s) =>
      s.id === "preview" ? [1] : s.id === "examples" || s.id === "variants" ? (s.children ?? []).map(() => 1) : []
    )
    expect(count).toBe(cells.length + 1) // + Install's own code block
  })

  test("only Install keeps a code block outside a cell; each cell's code stays mounted, invisible until picked", () => {
    // Code remains in the server markup but stays outside layout until selected.
    // It is not drawn, focusable or read out while inactive.
    const codePanels = (markup.match(/<div[^>]*role="tabpanel"[^>]*>/g) ?? []).filter((p) => /id="[^"]*-content-code"/.test(p))
    // The CodeBlock component draws its own pre in its previews; only the page's code views count here.
    expect(markup.match(/<pre\b(?![^>]*data-slot="code-block-content")/g)).toHaveLength(1 + codePanels.length)
    for (const panel of codePanels) {
      expect(panel).toContain('data-state="inactive"')
      expect(panel).toContain("data-[state=inactive]:invisible")
      expect(panel).toContain("data-[state=inactive]:absolute")
    }
  })

  test("has no token table", () => {
    expect(markup).not.toContain('id="tokens"')
  })

  test.runIf(hasPreview(spec.name) && controlsFor(spec).length === 0)("a preview with nothing to change has no props panel", () => {
    expect(markup).not.toContain(">Props</p>")
  })

  // The chart panel keeps the type in a switcher above the preview and shows only the props of the selected type
  // (line here), with the rest inside a collapsed Advanced group that closes the panel.
  const propsPanel = () => markup.match(spec.name === "chart" ? />Props<\/p>[\s\S]*?<\/details>/ : />Props<\/p>[\s\S]*?<\/ul>/)?.[0] ?? ""
  const panelControls = () => {
    const all = controlsFor(spec)
    if (spec.name !== "chart") return all
    return all.filter((c) => c.name !== "type" && !belongsToOtherType(c.name, "line"))
  }

  test.runIf(hasPreview(spec.name) && controlsFor(spec).length > 0)("every enum control in the props panel is a Select, or a segmented row for a few short values, named after its prop", () => {
    // Only the panel: a RadioGroup page shows a real radio group in its preview and examples.
    const panel = propsPanel()
    expect(panel.length).toBeGreaterThan(0)
    expect(panel).not.toContain('role="radiogroup"')
    // Select renders a hidden native select for form submission on the server; only visible ones are banned in the
    // panel. The calendar caption's month and year selects are native on purpose: the list is the platform's, and it
    // stays inside a DatePicker popover.
    const visibleSelects = [...panel.matchAll(/<select\b[^>]*>/g)].map((m) => m[0]).filter((tag) => !tag.includes('aria-hidden="true"'))
    expect(visibleSelects).toEqual([])
    const comboboxes = [...markup.matchAll(/<button[^>]*role="combobox"[^>]*>/g)].map((m) => m[0])
    for (const control of panelControls().filter((c) => c.kind === "select")) {
      if (isCompactEnum(control)) {
        expect(panel, control.name).toMatch(new RegExp(`role="tablist"[^>]*aria-label="${control.name}"|aria-label="${control.name}"[^>]*role="tablist"`))
      } else {
        expect(comboboxes.some((b) => b.includes(`aria-label="${control.name}"`)), control.name).toBe(true)
      }
    }
  })

  test.runIf(hasPreview(spec.name))("every boolean control in the props panel is the registry Switch, md, named after its prop", () => {
    const panel = propsPanel()
    const switches = [...panel.matchAll(/<button[^>]*role="switch"[^>]*>/g)].map((m) => m[0])
    const booleans = panelControls().filter((c) => c.kind === "switch")
    expect(switches).toHaveLength(booleans.length)
    for (const control of booleans) {
      const tag = switches.find((b) => b.includes(`aria-label="${control.name}"`))
      expect(tag, control.name).toBeDefined()
      expect(tag, control.name).toContain('data-slot="switch"')
      expect(tag, control.name).toContain('data-size="md"')
    }
  })
})
