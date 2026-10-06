import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { ComponentDoc } from "@/app/components/component-doc"
import { sectionsFor, variantId } from "@/lib/doc-sections"
import { controlsFor, hasPreview, visualEnums } from "@/lib/previews"
import { usage } from "@/lib/usage"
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

  test("every h2 and h3 with an id is in the outline, in order", () => {
    expect([...markup.matchAll(/<h[23][^>]* id="([^"]+)"/g)].map((m) => m[1])).toEqual(outline(spec))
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
      const group = markup.match(new RegExp(`<section[^>]*aria-labelledby="${variantId(prop)}"[^>]*>[\\s\\S]*?</section>`))?.[0] ?? ""
      for (const value of p.values!) expect(group, `${prop}=${value}`).toContain(`>${value}</span>`)
    }
  })

  test("has no token table", () => {
    expect(markup).not.toContain('id="tokens"')
  })

  test.runIf(hasPreview(spec.name))("every enum control in the props panel is a Select named after its prop", () => {
    // Only the panel: a RadioGroup page shows a real radio group in its preview and examples.
    const panel = markup.match(/>Props<\/p>[\s\S]*?<\/ul>/)?.[0] ?? ""
    expect(panel.length).toBeGreaterThan(0)
    expect(panel).not.toContain('role="radiogroup"')
    // Select renders a hidden native select for form submission on the server; only visible ones are banned.
    const visibleSelects = [...markup.matchAll(/<select\b[^>]*>/g)].map((m) => m[0]).filter((tag) => !tag.includes('aria-hidden="true"'))
    expect(visibleSelects).toEqual([])
    const comboboxes = [...markup.matchAll(/<button[^>]*role="combobox"[^>]*>/g)].map((m) => m[0])
    for (const control of controlsFor(spec).filter((c) => c.kind === "select")) {
      expect(comboboxes.some((b) => b.includes(`aria-label="${control.name}"`)), control.name).toBe(true)
    }
  })
})
