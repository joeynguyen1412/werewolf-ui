import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import {
  AVATAR_SAMPLE_SRC,
  PANEL_HIDDEN,
  controlsFor,
  hasPreview,
  propControls,
  previewCode,
  previewTree,
  defaultValues,
  inactiveControls,
  variantTrees,
  visualEnums,
  type Control,
} from "@/lib/previews"
import type { ComponentSpec } from "@/lib/spec"
import { buildTokens, repoRoot } from "./helpers/tokens"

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
    expect(names).toEqual(expect.arrayContaining(["mode", "numberOfMonths", ...(name === "calendar" ? ["rangeStartLabel", "rangeEndLabel"] : [])]))
    if (name === "date-picker") expect(names).not.toEqual(expect.arrayContaining(["rangeStartLabel", "rangeEndLabel"]))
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
    expect(range).toContain(name === "calendar" ? 'rangeStartLabel="arrival"' : 'rangeStartLabel="start of range"')
    // Nothing is picked in a variant cell, so single and range would look the same.
    expect(visualEnums(spec).map(([n]) => n)).not.toContain("mode")
  })

  test("sidebar preview keeps the toggle inside its logo header, with content and working initial collapse", () => {
    const spec = specs.find((s) => s.name === "sidebar")!
    const tree = previewTree(spec, { ...defaultValues(controlsFor(spec)), defaultCollapsed: true })
    const code = previewCode(tree)
    expect(code).toContain("<SidebarBrand")
    expect(code).not.toContain("<SidebarTrigger")
    expect(code).toContain("Your content appears here.")
    expect(code).toContain("defaultCollapsed")
    expect(code).toContain("leadingIcon={<IconHome")
    expect(code).not.toContain("count={0}")
    const markup = renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents })}</>)
    expect(markup).toContain('data-collapsed="true"')
    expect(markup).toMatch(/data-slot="sidebar-brand"[\s\S]*?<button[^>]*aria-label="Expand sidebar"/)
    expect(markup.match(/aria-label="Expand sidebar"/g)).toHaveLength(1)
    expect(markup).not.toContain('data-slot="sidebar-logo"')
  })

  test("every registry component with a preview has a control for each controllable prop", () => {
    for (const spec of specs) {
      if (!hasPreview(spec.name)) continue
      const names = new Set(propControls(spec).map((c) => c.name))
      for (const [name, prop] of Object.entries(spec.props)) {
        if (prop.platforms && !prop.platforms.includes("web")) continue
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
  // An input with an icon or fixed text sits in a group: the group opens before it (after the leading text and icon)
  // and closes after it (after the trailing icon and text).
  const icon = '<span data-slot="input-(?:icon|text)"[^>]*>[^]*?</span>'
  const groupOpen = `(?:<div data-slot="input-group"[^>]*>(?:${icon})*)?`
  const groupClose = `(?:(?:${icon})*</div>)?`
  const fixedTextIds = (markup: string) => new Set([...markup.matchAll(/<span data-slot="input-text"[^>]* id="([^"]+)"/g)].map((m) => m[1]))

  for (const example of spec.examples) {
    test(`${example.title}: every field uses the preview's wrapper, label and error classes`, () => {
      const out = render(example.code)
      for (const [, id] of out.matchAll(/<input\b[^>]* id="([^"]+)"/g)) {
        const label = `<label(?=[^>]* for="${escape(id)}")(?=[^>]* class="${field.label}")[^>]*>[^<]+</label>`
        expect(out, `field ${id}`).toMatch(new RegExp(`<div class="${field.wrapper}">${label}${groupOpen}<input\\b[^>]* id="${escape(id)}"`))
      }
      const fixedText = fixedTextIds(out)
      const described = [...out.matchAll(/ aria-describedby="([^"]+)"/g)].flatMap((m) => m[1].split(" ")).filter((id) => !fixedText.has(id))
      for (const id of described) {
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
      "apps/docs/components/theme-panel.tsx",
      "apps/docs/components/site-header.tsx",
      "apps/docs/app/[lang]/(library)/components/component-doc.tsx",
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

  test("controls and variants leave out props that do not apply on web", () => {
    for (const spec of specs) {
      const nativeOnly = Object.entries(spec.props).filter(([, p]) => p.platforms && !p.platforms.includes("web")).map(([name]) => name)
      const names = new Set(propControls(spec).map((c) => c.name))
      for (const name of nativeOnly) expect(names.has(name), `${spec.name}.${name}`).toBe(false)
      for (const [name] of visualEnums(spec)) expect(nativeOnly, `${spec.name}.${name}`).not.toContain(name)
    }
    const button = specs.find((s) => s.name === "button")!
    expect(propControls(button).some((c) => c.name === "type" || c.name === "asChild")).toBe(true)
  })

  test("visual enums skip the native type prop", () => {
    const byName = Object.fromEntries(specs.map((s) => [s.name, visualEnums(s).map(([n]) => n)]))
    expect(byName.button).toEqual(["variant", "size", "shape"])
    expect(byName.input).toEqual(["size"])
    expect(byName.badge).toEqual(["variant", "size"])
    expect(byName.token).toEqual(["color"])
    expect(byName.card).toEqual(["variant", "size"])
    expect(byName.select).toEqual(["size"])
    expect(byName.dialog).toEqual(["size"])
    expect(byName.calendar).toEqual(["weekStartsOn", "captionLayout"])
    // The chart page shows one type at a time behind a switcher, so it has no Variants section.
    expect(byName.chart).toEqual([])
    // The closed trigger looks the same for every first weekday, so only the size varies.
    expect(byName["date-picker"]).toEqual(["size"])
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

describe("props panel: readable labels, unit selects, no-op controls hidden", () => {
  const spec = (name: string) => specs.find((s) => s.name === name)!
  const control = (name: string, prop: string) => controlsFor(spec(name)).find((c) => c.name === prop)
  const select = (name: string, prop: string) => {
    const c = control(name, prop)
    expect(c?.kind, `${name}.${prop}`).toBe("select")
    return c as Extract<Control, { kind: "select" }>
  }
  const code = (name: string, values: Record<string, string | boolean> = {}) =>
    previewCode(previewTree(spec(name), { ...defaultValues(controlsFor(spec(name))), ...values }))
  const html = (name: string, values: Record<string, string | boolean> = {}) =>
    renderToStaticMarkup(
      <>
        {renderJsx(previewTree(spec(name), { ...defaultValues(controlsFor(spec(name))), ...values }), {
          components: scopeComponents,
          values: { ...exampleHandlers, open: true, setOpen: () => {} },
        })}
      </>
    )

  test.each(["calendar", "date-picker"])("%s week start is explicit for Calendar and automatic for DatePicker", (name) => {
    if (name === "date-picker") {
      expect(control(name, "weekStartsOn")).toBeUndefined()
      expect(code(name, { weekStartsOn: "1" })).not.toContain("weekStartsOn=")
      return
    }
    const c = select(name, "weekStartsOn")
    expect(c.options).toEqual(["0", "1"])
    expect(c.options.map((o) => c.labels?.[o])).toEqual(["Sunday", "Monday"])
    const out = code(name, { weekStartsOn: "1" })
    expect(out).toContain("weekStartsOn={1}")
    expect(out).not.toContain("Monday")
    expect(code(name)).not.toContain("weekStartsOn")
  })

  test("select dir and checkbox checked have human labels; the code keeps the prop value", () => {
    const dir = select("select", "dir")
    expect(dir.options.map((o) => dir.labels?.[o])).toEqual(["Left to right", "Right to left"])
    expect(code("select", { dir: "rtl" })).toContain('dir="rtl"')
    const checked = select("checkbox", "checked")
    expect(checked.options.map((o) => checked.labels?.[o])).toEqual(["Off", "On", "Mixed"])
    expect(code("checkbox", { checked: "indeterminate" })).toContain('defaultChecked="indeterminate"')
  })

  test.each(["popover", "dropdown-menu", "tooltip"])("%s sideOffset offers 4, 8 and 12 px only and prints a number", (name) => {
    const c = select(name, "sideOffset")
    expect(c.options).toEqual(["4", "8", "12"])
    expect(c.options.map((o) => c.labels?.[o])).toEqual(["4 px", "8 px", "12 px"])
    expect(c.default).toBe("4")
    expect(code(name, { sideOffset: "8" })).toContain("sideOffset={8}")
    expect(code(name)).not.toContain("sideOffset")
  })

  test("toast duration and tooltip delayDuration are selects with units; the code prints milliseconds", () => {
    const duration = select("toast", "duration")
    expect(duration.options).toEqual(["4000", "8000"])
    expect(duration.options.map((o) => duration.labels?.[o])).toEqual(["4 s", "8 s"])
    expect(duration.default).toBe("4000")
    expect(code("toast", { duration: "8000" })).toContain("duration: 8000")
    const delay = select("tooltip", "delayDuration")
    expect(delay.options).toEqual(["0", "200", "700"])
    expect(delay.options.map((o) => delay.labels?.[o])).toEqual(["0 ms", "200 ms", "700 ms"])
    expect(delay.default).toBe("200")
    expect(code("tooltip", { delayDuration: "700" })).toContain("delayDuration={700}")
  })

  test("token swatch picks a hue token, labelled, and prints var(--color-<hue>)", async () => {
    const c = select("token", "swatch")
    const hues = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"]
    expect(c.options).toEqual(["none", ...hues.map((h) => `var(--color-${h})`)])
    expect(c.labels?.none).toBe("None")
    expect(c.labels?.["var(--color-blue)"]).toBe("Blue")
    expect(c.default).toBe("none")
    expect(code("token")).not.toContain("swatch")
    expect(code("token", { swatch: "var(--color-blue)" })).toContain('swatch="var(--color-blue)"')
    // Every option is a real token, never a raw color.
    const { names } = await buildTokens()
    for (const option of c.options.slice(1)) expect(names, option).toContain(option.slice("var(--".length, -1))
  }, 60_000)

  test("combobox and select defaultValue offer the preview's own items, plus None", () => {
    const fruit = select("combobox", "defaultValue")
    const items = (name: string, tag: string) => [...code(name, name === "select" ? { groups: false } : {}).matchAll(new RegExp(`<${tag} value="([^"]+)">([^<]+)<`, "g"))]
    expect(fruit.options).toEqual(["none", ...items("combobox", "ComboboxItem").map((m) => m[1])])
    for (const [, value, text] of items("combobox", "ComboboxItem")) expect(fruit.labels?.[value]).toBe(text)
    expect(code("combobox")).not.toContain("defaultValue")
    expect(code("combobox", { defaultValue: "mango" })).toContain('defaultValue="mango"')

    const role = select("select", "defaultValue")
    for (const [, value, text] of items("select", "SelectItem")) expect(role.labels?.[value]).toBe(text)
    for (const [, value, text] of [...code("select", { groups: true }).matchAll(/<SelectItem value="([^"]+)">([^<]+)</g)]) {
      expect(role.labels?.[value]).toBe(text)
    }
    expect(code("select", { defaultValue: "editor" })).toContain('defaultValue="editor"')
    // Owner is not in the grouped list, so the code leaves it out instead of naming a missing item.
    expect(code("select", { defaultValue: "owner", groups: true })).not.toContain("defaultValue")
    expect([...inactiveControls("select", {})]).toContain("value")
  })

  const hidden: Record<string, string[]> = {
    chart: ["formatValue", "formatX", "hiddenSeries", "defaultHiddenSeries", "onHiddenSeriesChange", "domain", "range", "marker", "columns", "thresholds", "labels"],
    "context-menu": ["asChild", "modal", "destructive", "inset", "shortcut", "value"],
    "hover-card": ["asChild", "defaultOpen", "open"],
    "bottom-nav": ["label", "value", "href", "active", "asChild"],
    "scroll-area": ["tabIndex", "className"],
    alert: ["dismissLabel"],
    toast: ["open", "onOpenChange", "action", "dismissible"],
    toggle: ["pressed"],
    "toggle-group": ["value", "defaultValue", "loop"],
    toolbar: ["loop"],
    link: ["asChild", "href", "target", "rel"],
    command: ["label", "search", "loop", "open", "defaultOpen", "title", "description", "heading", "value", "textValue"],
    checkbox: ["name", "value", "required"],
    "color-picker": ["value", "open", "defaultOpen", "name", "align", "showHexField", "areaLabel", "hueLabel", "saturationLabel", "brightnessLabel", "hexLabel", "hexPlaceholder", "hexError", "title"],
    switch: ["name", "value", "required"],
    "radio-group": ["name", "required"],
    rating: ["value", "defaultValue", "onValueChange", "name", "required", "itemLabel", "valueText", "locale", "readOnly"],
    carousel: ["index", "defaultIndex"],
    select: ["name", "required"],
    slider: ["name"],
    list: ["leading", "title", "supporting", "trailing", "href", "onPress", "selected", "onSelectedChange", "disabled", "chevron", "leadingActions", "trailingActions"],
    counter: ["name", "required", "readOnly", "decrementLabel", "incrementLabel", "value", "onValueChange"],
    field: ["name", "id"],
    tokenizer: ["name"],
    button: ["type", "asChild"],
    avatar: ["alt", "src"],
    spinner: ["label"],
    separator: ["decorative"],
    skeleton: ["label"],
    accordion: ["headingLevel"],
    checklist: ["headingLevel"],
    navbar: ["active", "asChild", "href", "defaultOpen"],
    "resizable-panels": ["keyboardStep", "defaultSize", "minSize", "maxSize"],
    "message-bubble": ["dateTime", "value"],
    "emoji-picker": ["autoFocus"],
    "message-list": ["stickToBottom"],
    composer: ["value", "defaultValue", "name", "autoFocus", "submitOnEnter", "canSubmit"],
    "attachment-preview": ["src", "href"],
    "file-upload": ["value", "defaultValue", "onValueChange", "onFilesAdd", "onRemove", "onRetry", "accept", "maxSize", "maxFiles", "name", "inputId", "formatSize", "labels", "error", "hint"],
    "code-block": ["code", "wrap", "onWrapChange", "onCopy", "startLine", "maxHeight", "labels"],
    "conversation-list": ["dateTime", "active", "href", "asChild"],
    logo: ["name", "country"],
    "rich-text-editor": ["value", "defaultValue", "name", "autoFocus", "required", "contentClassName"],
    timeline: ["status", "icon", "avatar", "title", "time", "dateTime", "description", "current", "statusLabels"],
    dialog: ["modal"],
    popover: ["modal"],
    "dropdown-menu": ["modal", "loop", "asChild"],
    "date-picker": ["value", "defaultValue", "minDate", "maxDate", "locale", "weekStartsOn", "rangeStartLabel", "rangeEndLabel", "modal", "captionLayout"],
    "time-picker": ["value", "defaultValue", "name", "modal", "hourLabel", "minuteLabel"],
    input: ["readOnly"],
    "phone-input": ["value", "defaultValue", "country", "countries", "name", "readOnly", "required", "labels"],
    textarea: ["readOnly"],
    breadcrumb: ["asChild"],
    table: ["colSpan"],
    "tool-call": ["open", "defaultOpen"],
    citation: ["open", "defaultOpen"],
  }

  test.each(Object.entries(hidden))("%s: props that change nothing on screen have no panel control", (name, props) => {
    const names = controlsFor(spec(name)).map((c) => c.name)
    for (const prop of props) {
      expect(names, `${name}.${prop}`).not.toContain(prop)
      // They stay documented: the Props table lists every spec prop.
      expect(Object.keys(spec(name).props), `${name}.${prop}`).toContain(prop)
    }
    // The preview still renders with the spec defaults.
    expect(html(name).length).toBeGreaterThan(0)
  })

  test("the hidden list matches the central map, and visible markers stay", () => {
    for (const [name, props] of Object.entries(PANEL_HIDDEN)) {
      for (const prop of props) expect(hidden[name], `${name}.${prop}`).toContain(prop)
    }
    expect(controlsFor(spec("field")).map((c) => c.name)).toContain("required")
    expect(controlsFor(spec("label")).map((c) => c.name)).toContain("required")
    expect(controlsFor(spec("input")).map((c) => c.name)).toContain("type")
    expect(controlsFor(spec("breadcrumb"))).toEqual([])
  })

  test("counter: label and supporting text switch off, and the count keeps its name", () => {
    const names = controlsFor(spec("counter")).map((c) => c.name)
    expect(names).toEqual(expect.arrayContaining(["showLabel", "showSupportingText"]))
    expect(names).not.toContain("readOnly")
    expect(names).not.toContain("defaultValue")
    expect(code("counter")).toContain("<FieldLabel>Guests</FieldLabel>")
    expect(code("counter")).toContain("<FieldDescription>")
    const bare = code("counter", { showLabel: false, showSupportingText: false })
    expect(bare).not.toContain("<FieldLabel")
    expect(bare).not.toContain("<FieldDescription")
    expect(bare).toContain('aria-label="Guests"')
  })

  test("avatar code always names the avatar with alt={user.name}; the photo switch sets the sample image", () => {
    const out = code("avatar")
    expect(out).toContain("alt={user.name}")
    expect(out).toContain('const user = { name: "Ada Lovelace" }')
    expect(out.indexOf("const user")).toBeLessThan(out.indexOf("<Avatar"))
    expect(out).not.toContain("src=")
    // The printed form stays inside the JSX subset.
    const jsx = out.slice(out.indexOf("<Avatar"))
    expect(printJsx(parseJsx(jsx))).toBe(jsx)
    expect(html("avatar")).toContain('aria-label="Ada Lovelace"')
    expect(control("avatar", "photo")).toMatchObject({ kind: "switch", default: false })
    const photo = code("avatar", { photo: true })
    expect(photo).toContain(`src="${AVATAR_SAMPLE_SRC}"`)
    expect(photo).toContain(">AL</Avatar>")
    for (const v of variantTrees(spec("avatar"), "size")) expect(printJsx(v.tree)).toContain("alt={user.name}")
  })

  test("the avatar sample is a self-made SVG in apps/docs/public, served from the site root", () => {
    expect(AVATAR_SAMPLE_SRC.startsWith("/")).toBe(true)
    const file = path.join(repoRoot, "apps/docs/public", AVATAR_SAMPLE_SRC)
    expect(fs.existsSync(file)).toBe(true)
    const svg = fs.readFileSync(file, "utf8")
    expect(svg).toMatch(/^<svg\b/)
    // No hotlinked or embedded stock image.
    expect(svg).not.toMatch(/<image\b|href=|url\(/)
  })

  test("spinner code always prints label=\"Loading\"; accordion code never prints headingLevel", () => {
    expect(code("spinner")).toContain('label="Loading"')
    expect(code("spinner", { size: "lg" })).toContain('label="Loading"')
    expect(code("accordion")).not.toContain("headingLevel")
    expect(visualEnums(spec("accordion")).map(([n]) => n)).not.toContain("headingLevel")
  })
})
