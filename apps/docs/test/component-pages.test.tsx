import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { controlsFor, hasPreview, propControls, previewCode, previewTree, defaultValues, variantTrees, visualEnums } from "@/lib/previews"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const specsDir = path.join(repoRoot, "components")
const specs = fs
  .readdirSync(specsDir)
  .filter((f) => f.endsWith(".spec.json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(specsDir, f), "utf8")) as ComponentSpec)

describe("component page previews", () => {
  test("every registry component with a preview has a control for each controllable prop", () => {
    for (const spec of specs) {
      if (!hasPreview(spec.name)) continue
      const names = new Set(propControls(spec).map((c) => c.name))
      for (const [name, prop] of Object.entries(spec.props)) {
        if (prop.type === "enum" || prop.type === "boolean" || prop.type === "string" || prop.type === "number") {
          expect(names.has(name), `${spec.name}.${name}`).toBe(true)
        }
      }
    }
  })

  test("every example parses, round-trips, and renders", () => {
    for (const spec of specs) {
      for (const example of spec.examples) {
        const tree = parseJsx(example.code)
        expect(printJsx(tree).replace(/\s+/g, " ").trim().length).toBeGreaterThan(0)
        // Re-parse the printed form so print stays inside the supported subset.
        const again = parseJsx(printJsx(tree))
        expect(printJsx(again)).toBe(printJsx(tree))
        const markup = renderToStaticMarkup(
          <>{renderJsx(tree, { components: scopeComponents, values: { open: false, setOpen: () => {} } })}</>
        )
        expect(markup.length, `${spec.name} / ${example.title}`).toBeGreaterThan(0)
      }
    }
  })

  test("preview tree and code stay in sync for default values", () => {
    for (const spec of specs) {
      if (!hasPreview(spec.name)) continue
      const values = defaultValues(controlsFor(spec))
      const tree = previewTree(spec, values)
      const code = previewCode(tree)
      expect(code).toContain(`from "@`)
      expect(renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: { open: true, setOpen: () => {} } })}</>).length).toBeGreaterThan(0)
    }
  })
})

describe("Input preview is accessible", () => {
  const spec = specs.find((s) => s.name === "input")!
  const render = (values: Record<string, string | boolean>) =>
    renderToStaticMarkup(<>{renderJsx(previewTree(spec, values), { components: scopeComponents })}</>)
  const defaults = defaultValues(controlsFor(spec))

  test("has a visible label linked to the input, not just a placeholder", () => {
    const out = render(defaults)
    const id = out.match(/<input[^>]* id="([^"]+)"/)?.[1]
    expect(id).toBeTruthy()
    expect(out).toMatch(new RegExp(`<label[^>]* for="${id}"[^>]*>[^<]+</label>`))
  })

  test("an empty label control still leaves a label", () => {
    expect(render({ ...defaults, label: "" })).toMatch(/<label[^>]*>[^<]+<\/label>/)
  })

  test("invalid adds error text linked with aria-describedby", () => {
    const valid = render(defaults)
    expect(valid).not.toContain("aria-describedby")
    expect(valid).not.toContain(`aria-invalid="`)
    const out = render({ ...defaults, "aria-invalid": true })
    const describedBy = out.match(/aria-describedby="([^"]+)"/)?.[1]
    expect(out).toContain('aria-invalid="true"')
    expect(out).toMatch(new RegExp(`<p[^>]* id="${describedBy}"[^>]*class="[^"]*text-text-danger`))
  })
})

test("playground routes are gone; redirects live in next.config", () => {
  expect(fs.existsSync(path.join(repoRoot, "apps/docs/app/playground"))).toBe(false)
  const config = fs.readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8")
  expect(config).toContain("/playground")
  expect(config).toContain("/components/")
})

describe("variants", () => {
  const html = (tree: ReturnType<typeof previewTree>) =>
    renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: { open: false, setOpen: () => {} } })}</>)

  test("visual enums skip the native type prop", () => {
    const byName = Object.fromEntries(specs.map((s) => [s.name, visualEnums(s).map(([n]) => n)]))
    expect(byName.button).toEqual(["variant", "size"])
    expect(byName.input).toEqual(["size"])
    expect(byName.badge).toEqual(["variant"])
    expect(byName.token).toEqual(["color"])
    expect(byName.card).toEqual([])
  })

  test("one tree per value, in spec order, with unique ids across the group", () => {
    for (const spec of specs) {
      for (const [prop, p] of visualEnums(spec)) {
        const trees = variantTrees(spec, prop)
        expect(trees.map((t) => t.value)).toEqual(p.values)
        const markup = trees.map((t) => html(t.tree)).join("")
        const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
        expect(new Set(ids).size, `${spec.name}.${prop}`).toBe(ids.length)
      }
    }
  })

  test("labels follow their suffixed input", () => {
    const input = specs.find((s) => s.name === "input")!
    const sm = variantTrees(input, "size").find((t) => t.value === "sm")!
    expect(html(sm.tree)).toContain('for="preview-input-size-sm"')
    expect(html(sm.tree)).toContain('id="preview-input-size-sm"')
  })

  test("a non-default value shows as a prop in the code", () => {
    const button = specs.find((s) => s.name === "button")!
    const lg = variantTrees(button, "size").find((t) => t.value === "lg")!
    expect(printJsx(lg.tree)).toContain('size="lg"')
  })
})
