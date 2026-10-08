import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { controlsFor, hasPreview, propControls, previewCode, previewTree, defaultValues, inactiveControls, variantTrees, visualEnums } from "@/lib/previews"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const specsDir = path.join(repoRoot, "components")
const specs = fs
  .readdirSync(specsDir)
  .filter((f) => f.endsWith(".spec.json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(specsDir, f), "utf8")) as ComponentSpec)

describe("component page previews", () => {
  test("date-picker controls are unique and unsupported object fields are inactive", () => {
    const spec = specs.find((s) => s.name === "date-picker")!
    const names = controlsFor(spec).map((control) => control.name)
    expect(names.filter((name) => name === "placeholder")).toHaveLength(1)
    expect([...inactiveControls("date-picker", {})]).toEqual(expect.arrayContaining(["value", "defaultValue", "minDate", "maxDate", "locale"]))
  })

  test("calendar previews the inline grid, not the DatePicker", () => {
    const spec = specs.find((s) => s.name === "calendar")!
    const code = previewCode(previewTree(spec, defaultValues(controlsFor(spec))))
    expect(code).toContain("<Calendar")
    expect(code).not.toContain("DatePicker")
    expect([...inactiveControls("calendar", {})]).toEqual(expect.arrayContaining(["value", "defaultValue", "minDate", "maxDate", "locale"]))
  })

  test.each(["calendar", "date-picker"])("%s previews mode and numberOfMonths; the range words wait for range mode", (name) => {
    const spec = specs.find((s) => s.name === name)!
    const names = controlsFor(spec).map((control) => control.name)
    expect(names).toEqual(expect.arrayContaining(["mode", "numberOfMonths", "rangeStartLabel", "rangeEndLabel"]))
    expect([...inactiveControls(name, {})]).toEqual(expect.arrayContaining(["rangeStartLabel", "rangeEndLabel"]))
    expect([...inactiveControls(name, { mode: "range" })]).not.toContain("rangeStartLabel")
    const defaults = defaultValues(controlsFor(spec))
    const tag = name === "calendar" ? "<Calendar" : "<DatePicker"
    const single = previewCode(previewTree(spec, { ...defaults, rangeStartLabel: "arrival" }))
    expect(single).toContain(tag)
    expect(single).not.toContain("mode=")
    expect(single).not.toContain("rangeStartLabel")
    const range = previewCode(previewTree(spec, { ...defaults, mode: "range", numberOfMonths: "2", rangeStartLabel: "arrival" }))
    expect(range).toContain('mode="range"')
    expect(range).toContain("numberOfMonths={2}")
    expect(range).toContain('rangeStartLabel="arrival"')
    // Nothing is picked in a variant cell, so single and range would look the same.
    expect(visualEnums(spec).map(([n]) => n)).not.toContain("mode")
  })

  test("sidebar preview includes a trigger, slot icons, and a working initial collapse", () => {
    const spec = specs.find((s) => s.name === "sidebar")!
    const tree = previewTree(spec, { ...defaultValues(controlsFor(spec)), defaultCollapsed: true })
    const code = previewCode(tree)
    expect(code).toContain("<SidebarTrigger")
    expect(code).toContain("defaultCollapsed")
    expect(code).toContain("leadingIcon={<HouseIcon")
    expect(code).not.toContain("count={0}")
    const markup = renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents })}</>)
    expect(markup).toContain('data-collapsed="true"')
  })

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
          <>{renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open: false, setOpen: () => {} } })}</>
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
      expect(renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open: true, setOpen: () => {} } })}</>).length).toBeGreaterThan(0)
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

  test("the icon control puts the icon in the group; the label still points at the input", () => {
    for (const position of ["leading", "trailing"]) {
      const out = render({ ...defaults, icon: position })
      expect(out).toContain('data-slot="input-group"')
      expect(out).toMatch(new RegExp(`<span data-slot="input-icon" data-position="${position}" aria-hidden="true"`))
      const id = out.match(/<input[^>]* id="([^"]+)"/)?.[1]
      expect(out).toMatch(new RegExp(`<label[^>]* for="${id}"[^>]*>[^<]+</label>`))
    }
    expect(render(defaults)).not.toContain("input-group")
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

// Agents copy spec examples, so every Input example must follow the spec's own guideline (a visible label
// pointing at the input's id, never aria-label alone) in the same field markup as the preview.
describe("Input examples have a visible label", () => {
  const spec = specs.find((s) => s.name === "input")!
  const render = (code: string) =>
    renderToStaticMarkup(<>{renderJsx(parseJsx(code), { components: scopeComponents, values: { ...exampleHandlers, open: false, setOpen: () => {} } })}</>)
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const idsIn = (markup: string) => [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  // The invalid preview has every part an example field copies: wrapper, label and error text.
  const preview = renderToStaticMarkup(
    <>{renderJsx(previewTree(spec, { ...defaultValues(controlsFor(spec)), "aria-invalid": true }), { components: scopeComponents })}</>
  )
  const previewClass = (tag: string) => escape(preview.match(new RegExp(`<${tag}\\b[^>]* class="([^"]+)"`))![1])
  const field = { wrapper: previewClass("div"), label: previewClass("label"), error: previewClass("p") }
  // An input with leadingIcon or trailingIcon sits in a group: the group opens before it (after the leading icon)
  // and closes after it (after the trailing icon).
  const icon = '<span data-slot="input-icon"[^>]*>[^]*?</span>'
  const groupOpen = `(?:<div data-slot="input-group"[^>]*>(?:${icon})?)?`
  const groupClose = `(?:(?:${icon})?</div>)?`

  for (const example of spec.examples) {
    test(`${example.title}: every field uses the preview's wrapper, label and error classes`, () => {
      const out = render(example.code)
      for (const [, id] of out.matchAll(/<input\b[^>]* id="([^"]+)"/g)) {
        const label = `<label(?=[^>]* for="${escape(id)}")(?=[^>]* class="${field.label}")[^>]*>[^<]+</label>`
        expect(out, `field ${id}`).toMatch(new RegExp(`<div class="${field.wrapper}">${label}${groupOpen}<input\\b[^>]* id="${escape(id)}"`))
      }
      for (const [, id] of out.matchAll(/ aria-describedby="([^"]+)"/g)) {
        const error = `<p(?=[^>]* id="${escape(id)}")(?=[^>]* class="${field.error}")[^>]*>[^<]+</p>`
        expect(out, `error text ${id} right after its input, inside the wrapper`).toMatch(new RegExp(`/>${groupClose}${error}</div>`))
      }
    })
  }

  for (const example of spec.examples) {
    test(`${example.title}: every <input> has a <label for> that points at its id`, () => {
      const out = render(example.code)
      const inputs = out.match(/<input\b[^>]*>/g) ?? []
      expect(inputs.length, "example renders no <input>").toBeGreaterThan(0)
      for (const tag of inputs) {
        const id = tag.match(/ id="([^"]+)"/)?.[1]
        expect(id, `${tag} has no id`).toBeTruthy()
        expect(out, `no visible <label for="${id}">`).toMatch(new RegExp(`<label[^>]* for="${escape(id!)}"[^>]*>[^<]*\\S[^<]*</label>`))
        expect(tag, "aria-label overrides the visible label").not.toMatch(/ aria-label="/)
      }
    })
  }

  test("example ids are unique on the page (examples, preview, page chrome)", () => {
    const chrome = [
      "apps/docs/app/[lang]/layout.tsx",
      "apps/docs/components/docs-sidebar.tsx",
      "apps/docs/components/accent-picker.tsx",
      "apps/docs/components/site-header.tsx",
      "apps/docs/app/[lang]/(docs)/components/component-doc.tsx",
    ].flatMap((f) =>
      idsIn(fs.readFileSync(path.join(repoRoot, f), "utf8"))
    )
    const ids = [...spec.examples.flatMap((e) => idsIn(render(e.code))), ...idsIn(preview), ...chrome]
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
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
    renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open: false, setOpen: () => {} } })}</>)

  test("visual enums skip the native type prop", () => {
    const byName = Object.fromEntries(specs.map((s) => [s.name, visualEnums(s).map(([n]) => n)]))
    expect(byName.button).toEqual(["variant", "size"])
    expect(byName.input).toEqual(["size"])
    expect(byName.badge).toEqual(["variant"])
    expect(byName.token).toEqual(["color"])
    expect(byName.card).toEqual([])
    expect(byName.select).toEqual(["size"])
    expect(byName.dialog).toEqual(["size"])
    expect(byName.calendar).toEqual(["weekStartsOn"])
    // The closed trigger looks the same for every first weekday.
    expect(byName["date-picker"]).toEqual([])
  })

  test("one tree per value, in spec order, with unique ids across the group", () => {
    for (const spec of specs) {
      for (const [prop, p] of visualEnums(spec)) {
        const trees = variantTrees(spec, prop)
        expect(trees.map((t) => t.value)).toEqual(p.values)
        // One render, like VariantGroup: ids from useId (tabs, for one) are only unique within one React tree.
        const markup = html(trees.flatMap((t) => t.tree))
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
