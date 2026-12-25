import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import Ajv2020 from "ajv/dist/2020.js"

import type { ComponentSpec } from "@/lib/spec"
import { STATE_PART_VARIANT, STATE_VARIANT, bindingsFor, boundStates, classFor } from "@/lib/spec"
import { parseJsx } from "@/lib/jsx-lite"
import { buildTokens, repoRoot } from "./helpers/tokens"

const specDir = path.join(repoRoot, "components")
const schema = JSON.parse(fs.readFileSync(path.join(specDir, "spec.schema.json"), "utf8"))
const specFiles = fs.readdirSync(specDir).filter((f) => f.endsWith(".spec.json"))
const draftDir = path.join(specDir, "drafts")
const draftFiles = fs.existsSync(draftDir) ? fs.readdirSync(draftDir).filter((f) => f.endsWith(".spec.json")) : []
const read = (dir: string, file: string) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as ComponentSpec
const specs = [
  ...specFiles.map((file) => ({ file, spec: read(specDir, file) })),
  ...draftFiles.map((file) => ({ file: `drafts/${file}`, spec: read(draftDir, file) })),
]

let tokens: { dark: Record<string, string>; light: Record<string, string> }
beforeAll(async () => {
  tokens = await buildTokens()
})

/** Every combination of the spec's variant props, e.g. [{ variant: "solid", size: "sm" }, ...]. */
function combinations(spec: ComponentSpec): Record<string, string>[] {
  const props = new Set([...Object.keys(spec.tokens.variants ?? {}), ...(spec.tokens.compoundVariants ?? []).flatMap((c) => Object.keys(c.when))])
  return [...props].reduce<Record<string, string>[]>(
    (acc, prop) => acc.flatMap((sel) => (spec.props[prop].values ?? []).map((v) => ({ ...sel, [prop]: v }))),
    [{}]
  )
}

test("every state with a class variant is a schema state, and every one is used by a spec", () => {
  const schemaStates: string[] = schema.properties.states.items.enum
  const used = new Set(specs.flatMap(({ spec }) => boundStates(spec)))
  for (const state of Object.keys(STATE_VARIANT)) {
    expect(schemaStates, state).toContain(state)
    expect(used.has(state), `${state} has a class variant but no spec binds it (dead mapping)`).toBe(true)
  }
})

test("read-only only uses CSS :read-only on a native input part; everything else reads data-read-only", () => {
  // :read-only matches any element the user cannot edit (a div, a button), so it is never a global state variant.
  expect(STATE_VARIANT).not.toHaveProperty("read-only")
  expect(STATE_PART_VARIANT["read-only"]).toEqual({ input: "read-only:" })
  expect(() => classFor({ state: "read-only", part: "root", property: "color", token: "color-text-secondary" })).toThrow()
  for (const { file, spec } of specs) {
    const readOnly = bindingsFor(spec, {}).filter((b) => b.state === "read-only")
    if (readOnly.length === 0) continue
    expect(spec.stateAttributes?.["read-only"], file).toBe("data-read-only")
    for (const b of readOnly) {
      if (b.part === "input") expect(b.className, `${file} ${b.part}`).toMatch(/^read-only:/)
      else expect(b.className, `${file} ${b.part}`).toMatch(/^(in-)?data-read-only:/)
    }
  }
  const number = specs.find(({ spec }) => spec.name === "number-input")!.spec
  const classes = bindingsFor(number, {}).filter((b) => b.state === "read-only").map((b) => `${b.part} ${b.className}`)
  expect(classes).toEqual(["root data-read-only:bg-background-surface", "input read-only:text-text-secondary"])
  const rating = specs.find(({ spec }) => spec.name === "rating")!.spec
  expect(bindingsFor(rating, {}).filter((b) => b.state === "read-only").every((b) => b.className.startsWith("in-data-read-only:"))).toBe(true)
})

test("size-icon tokens on an icon part map to the default icon size class, and the specs bind them", () => {
  const defaultClass = (token: string) => `[&_svg:not([class*='size-'])]:${token}`
  for (const part of ["icon", "groupIcon"]) {
    for (const property of ["width", "height"]) {
      expect(classFor({ part, property, token: "size-icon-md" }), `${part}.${property}`).toBe(defaultClass("size-icon-md"))
    }
  }
  expect(() => classFor({ part: "root", property: "width", token: "size-icon-md" })).not.toThrow()
  expect(classFor({ part: "root", property: "width", token: "size-icon-md" })).toBe("w-icon-md")
  const bound: Record<string, string> = { button: "icon", toggle: "icon", tabs: "icon", input: "groupIcon", badge: "icon", token: "icon", label: "icon", avatar: "icon" }
  for (const [name, part] of Object.entries(bound)) {
    const spec = specs.find((entry) => entry.spec.name === name)!.spec
    const rows = bindingsFor(spec, {}).filter((row) => row.part === part && row.token.startsWith("size-icon-"))
    expect(rows.map((row) => row.property).sort(), name).toEqual(["height", "width"])
    for (const row of rows) expect(row.className, name).toBe(defaultClass(row.token))
  }
  const sizes = (name: string) => {
    const spec = specs.find((entry) => entry.spec.name === name)!.spec
    return Object.fromEntries((spec.props.size.values ?? []).map((size) => [size, bindingsFor(spec, { size }).find((row) => row.token.startsWith("size-icon-") && row.property === "width")?.token]))
  }
  expect(sizes("button")).toEqual({ sm: "size-icon-md", md: "size-icon-md", lg: "size-icon-md", xl: "size-icon-lg" })
  expect(sizes("input")).toEqual({ sm: "size-icon-md", md: "size-icon-md", lg: "size-icon-md", xl: "size-icon-lg" })
  expect(sizes("avatar")).toEqual({ xs: "size-icon-sm", sm: "size-icon-sm", md: "size-icon-md", lg: "size-icon-lg", xl: undefined })
})

test("size-inline tokens map to the inline utilities, size-target-min stays a variable", () => {
  const cls = (property: string, token: string) => classFor({ part: "root", property, token })
  expect(cls("height", "size-inline-sm")).toBe("h-inline-sm")
  expect(cls("width", "size-inline-md")).toBe("w-inline-md")
  expect(cls("min-height", "size-inline-xs")).toBe("min-h-inline-xs")
  expect(cls("min-width", "size-inline-md")).toBe("min-w-inline-md")
  expect(cls("min-width", "size-target-min")).toBe("min-w-(--size-target-min)")
})

test("draft specs are status draft and have no registry component yet", () => {
  const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as { items: { name: string }[] }
  const names = new Set(registry.items.map((item) => item.name))
  for (const file of draftFiles) {
    const spec = read(draftDir, file)
    expect(spec.status, file).toBe("draft")
    expect(names.has(spec.name), `${file}: move the spec to components/ once the component is in the registry`).toBe(false)
    expect(specFiles, file).not.toContain(file)
  }
})

test("there is at least one spec", () => {
  expect(specFiles).toContain("button.spec.json")
})

test("stateAttributes accept only plain data attributes and the listed data-[state=...] values", () => {
  const pattern = new RegExp(schema.properties.stateAttributes.additionalProperties.pattern)
  for (const ok of ["data-disabled", "data-read-only", "data-[state=on]", "data-[state=checked]", "data-[state=checkeddisabled]"]) {
    expect(pattern.test(ok), ok).toBe(true)
  }
  for (const bad of ["data-[state=anything]", "data-[orientation=vertical]", "data-[foo=bar]"]) {
    expect(pattern.test(bad), bad).toBe(false)
  }
})

describe("native-ready schema additions", () => {
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema)
  const base = () => {
    const spec = structuredClone(read(specDir, "badge.spec.json")) as unknown as Record<string, any>
    return spec
  }
  const accepts = (mutate: (spec: Record<string, any>) => void) => {
    const spec = base()
    mutate(spec)
    validate(spec)
    return validate.errors ?? []
  }
  const rejects = (mutate: (spec: Record<string, any>) => void) => {
    const spec = base()
    mutate(spec)
    return validate(spec) === false
  }
  const button = () => ({
    kind: "box",
    axis: "horizontal",
    align: "center",
    justify: "center",
    children: [
      { part: "icon", kind: "slot", slot: "leadingIcon", when: "leadingIcon" },
      { part: "label", kind: "text", slot: "label" },
      { part: "icon", kind: "slot", slot: "trailingIcon", when: "trailingIcon" },
    ],
  })

  test("the committed specs stay valid with the additions in the schema", () => {
    for (const { file, spec } of specs) {
      expect(validate(spec), `${file}: ${JSON.stringify(validate.errors)}`).toBe(true)
    }
    expect(specs.length).toBeGreaterThanOrEqual(77)
  })

  test("structure accepts every kind, repeated parts and every when form", () => {
    expect(accepts((s) => { s.structure = { root: button() } })).toEqual([])
    for (const node of [
      { kind: "box", children: [] },
      { part: "label", kind: "text", slot: "label" },
      { part: "icon", kind: "slot", slot: "leadingIcon", when: "leadingIcon" },
      { part: "track", kind: "shape", shape: "rect" },
      { part: "thumb", kind: "shape", shape: "circle", when: "size=lg" },
      { part: "input", kind: "field" },
      { part: "spinner", kind: "spinner", when: "loading" },
      { part: "rule", kind: "divider" },
      { kind: "spacer" },
      { part: "marker", kind: "text", slot: "requiredText", when: "required", accessibilityHidden: true },
    ]) {
      expect(accepts((s) => { s.structure = { root: { kind: "box", children: [node] } } }), JSON.stringify(node)).toEqual([])
    }
  })

  test("structure rejects an unknown kind, a bad when, a missing slot or shape and stray keys", () => {
    expect(rejects((s) => { s.structure = { root: { kind: "grid" } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", children: [{ part: "x", kind: "carousel" }] } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", children: [{ part: "x", kind: "text", when: "not a prop" }] } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", children: [{ part: "x", kind: "slot" }] } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", children: [{ part: "x", kind: "shape" }] } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", children: [{ part: "x", kind: "shape", shape: "star" }] } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", color: "red" } } })).toBe(true)
    expect(rejects((s) => { s.structure = { root: { kind: "box", accessibilityHidden: "yes" } } })).toBe(true)
    expect(rejects((s) => { s.structure = { label: { kind: "text" } } })).toBe(true)
    expect(rejects((s) => { s.structure = {} })).toBe(true)
  })

  test("a binding value is a token name or an { expr } object", () => {
    expect(accepts((s) => { s.tokens.base.root.height = { expr: "size-element-${size} / 2 + 2 * border-width" } })).toEqual([])
    expect(accepts((s) => { s.tokens.base.root.height = { expr: "(size-element-md - 4) / 2" } })).toEqual([])
    expect(accepts((s) => { s.tokens.variants.size.md.root.height = { expr: "size-inline-md + 1.5" } })).toEqual([])
  })

  test("a binding value rejects a raw number, a raw string value, an empty or unsafe expr and extra keys", () => {
    expect(rejects((s) => { s.tokens.base.root.height = 24 })).toBe(true)
    expect(rejects((s) => { s.tokens.base.root.height = "24px" })).toBe(true)
    expect(rejects((s) => { s.tokens.base.root.height = { expr: "" } })).toBe(true)
    expect(rejects((s) => { s.tokens.base.root.height = { expr: 12 } })).toBe(true)
    expect(rejects((s) => { s.tokens.base.root.height = {} })).toBe(true)
    expect(rejects((s) => { s.tokens.base.root.height = { expr: "size-element-md", extra: true } })).toBe(true)
    for (const bad of ["size-element-md; alert(1)", "size-element-md % 2", "size-element-md ^ 2", "size-element-md\n+ 1", "size-element-md, 2", "`size`", "size-element-md & 1"]) {
      expect(rejects((s) => { s.tokens.base.root.height = { expr: bad } }), bad).toBe(true)
    }
  })

  test("params describe a function prop and nothing else", () => {
    expect(accepts((s) => {
      s.props.onCheckedChange = {
        type: "function",
        description: "Called when the value changes.",
        params: [{ name: "checked", type: "boolean" }, { name: "label", type: "string" }, { name: "count", type: "number" }, { name: "next", type: "variant" }],
      }
    })).toEqual([])
    expect(accepts((s) => { s.props.onPress = { type: "function", description: "Pressed.", platforms: ["ios", "android"], params: [] } })).toEqual([])
    expect(rejects((s) => { s.props.dot.params = [{ name: "x", type: "boolean" }] })).toBe(true)
    expect(rejects((s) => { s.props.variant.params = [] })).toBe(true)
    expect(rejects((s) => { s.props.onPress = { type: "function", description: "x", params: [{ name: "Bad Name", type: "boolean" }] } })).toBe(true)
    expect(rejects((s) => { s.props.onPress = { type: "function", description: "x", params: [{ name: "ok" }] } })).toBe(true)
    expect(rejects((s) => { s.props.onPress = { type: "function", description: "x", params: [{ name: "ok", type: "boolean", extra: 1 }] } })).toBe(true)
  })

  test("behavior accepts each known key and rejects any other", () => {
    expect(accepts((s) => {
      s.behavior = {
        toggle: { prop: "checked", default: "defaultChecked", event: "onCheckedChange", on: "press" },
        busy: { when: "loading", blocksPress: true, keepsFocus: true },
        clear: { when: "clearable", part: "groupButton" },
        reveal: { when: "showPasswordToggle", prop: "secure" },
        tip: { content: "content", side: "side", align: "align", disabled: "disabled", open: "open", onOpenChange: "onOpenChange" },
      }
    })).toEqual([])
    for (const one of [
      { toggle: { prop: "checked", event: "onCheckedChange" } },
      { busy: { when: "loading" } },
      { clear: { when: "clearable", part: "groupButton" } },
      { reveal: { when: "showPasswordToggle", prop: "secure" } },
      { tip: { content: "content", side: "side", align: "align", disabled: "disabled" } },
      { present: { layer: "popover", prop: "open", event: "onOpenChange" } },
      { present: { layer: "menu" } },
    ]) {
      expect(accepts((s) => { s.behavior = one }), JSON.stringify(one)).toEqual([])
    }
    expect(rejects((s) => { s.behavior = { swipe: { when: "x" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { toggle: { prop: "checked", event: "onCheckedChange", on: "hover" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { toggle: { prop: "checked" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { busy: { when: "loading", blocksPress: "yes" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { clear: { when: "clearable" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { busy: { when: "loading", extra: true } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { tip: { content: "content", side: "side" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { tip: { content: "content", side: "side", align: "align", disabled: "disabled", extra: true } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { present: { layer: "popover" } } })).toBe(true)
    expect(rejects((s) => { s.behavior = { hint: { when: "tooltip", part: "info", label: "tooltipLabel" } } })).toBe(true)
  })

  test("the native block accepts status, deferred, a11y and examples", () => {
    expect(accepts((s) => {
      s.native = {
        status: { ios: "pilot", android: "pilot" },
        deferred: { variant: ["glossy", "destructive-glossy"], props: ["asChild", "type"] },
        a11y: { ios: { traits: ["isButton"], label: "label", hint: null }, android: { role: "Button" } },
        examples: [
          { title: "Default", swift: "WerewolfButton(\"Save\") { save() }", kotlin: "WerewolfButton(onClick = { save() }) { Text(\"Save\") }" },
          { title: "Swift only", description: "Only on iOS.", swift: "WerewolfBadge(\"New\")" },
        ],
      }
    })).toEqual([])
    for (const status of ["draft", "stable", "pilot", "deprecated"]) {
      expect(accepts((s) => { s.native = { status: { ios: status } } }), status).toEqual([])
    }
    expect(accepts((s) => { s.native = {} })).toEqual([])
  })

  test("the native block rejects a status outside the lifecycle and unknown shapes", () => {
    for (const status of ["beta", "none", "Pilot", "", 1]) {
      expect(rejects((s) => { s.native = { status: { ios: status } } }), String(status)).toBe(true)
    }
    expect(rejects((s) => { s.native = { status: { web: "pilot" } } })).toBe(true)
    expect(rejects((s) => { s.native = { status: { ios: "pilot" }, metrics: { height: 24 } } })).toBe(true)
    expect(rejects((s) => { s.native = { deferred: { variant: "glossy" } } })).toBe(true)
    expect(rejects((s) => { s.native = { deferred: { variant: [] } } })).toBe(true)
    expect(rejects((s) => { s.native = { examples: [{ swift: "x" }] } })).toBe(true)
    expect(rejects((s) => { s.native = { examples: [{ title: "No code" }] } })).toBe(true)
    expect(rejects((s) => { s.native = { examples: [{ title: "x", swift: "y", tsx: "z" }] } })).toBe(true)
    expect(rejects((s) => { s.native = { a11y: { windows: {} } } })).toBe(true)
    expect(rejects((s) => { s.native = { a11y: { ios: { traits: "isButton" } } } })).toBe(true)
  })

  test("the schema has no metrics block", () => {
    expect(JSON.stringify(schema)).not.toMatch(/"metrics"/)
    expect(rejects((s) => { s.metrics = { height: 24 } })).toBe(true)
  })

  test("bindingsFor skips expr bindings in the class check and keeps token bindings", () => {
    const spec = structuredClone(read(specDir, "badge.spec.json")) as unknown as Record<string, any>
    spec.tokens.base.root.height = { expr: "size-inline-md + 2 * border-width" }
    spec.tokens.base.root.gap = "spacing-xs"
    const rows = bindingsFor(spec as unknown as ComponentSpec, { variant: "default", size: "md" })
    expect(rows.some((b) => b.part === "root" && b.property === "height" && b.scope === "base")).toBe(false)
    expect(rows.find((b) => b.property === "gap" && b.scope === "base")?.className).toBe("gap-xs")
    expect(() => bindingsFor(spec as unknown as ComponentSpec, { variant: "default", size: "sm" })).not.toThrow()
    expect(bindingsFor(spec as unknown as ComponentSpec, { variant: "default", size: "md" }).every((b) => typeof b.token === "string")).toBe(true)
  })
})

describe.each(specs)("$file", ({ file, spec }) => {
  test("validates against spec.schema.json", () => {
    const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema)
    const ok = validate(spec)
    expect(validate.errors ?? [], JSON.stringify(validate.errors, null, 2)).toEqual([])
    expect(ok).toBe(true)
  })

  test("name matches the file name", () => {
    expect(path.basename(file)).toBe(`${spec.name}.spec.json`)
  })

  test("every bound token exists in both modes", () => {
    for (const selection of combinations(spec)) {
      for (const b of bindingsFor(spec, selection)) {
        expect(tokens.dark, `${b.scope} ${b.part}.${b.property}`).toHaveProperty([b.token])
        expect(tokens.light, `${b.scope} ${b.part}.${b.property}`).toHaveProperty([b.token])
      }
    }
  })

  test("bindings only use parts from the anatomy", () => {
    for (const selection of combinations(spec)) {
      for (const b of bindingsFor(spec, selection)) expect(Object.keys(spec.anatomy)).toContain(b.part)
    }
  })

  test("every listed state except default has bindings, and nothing else does", () => {
    expect(boundStates(spec).sort()).toEqual(spec.states.filter((s) => s !== "default").sort())
  })

  test("variant bindings cover exactly the values of an enum prop", () => {
    for (const [prop, byValue] of Object.entries(spec.tokens.variants ?? {})) {
      expect(spec.props[prop]?.type, `${prop} must be an enum prop`).toBe("enum")
      expect(Object.keys(byValue).sort()).toEqual([...(spec.props[prop].values ?? [])].sort())
    }
    for (const [prop, byValue] of Object.entries(spec.tokens.variantStates ?? {})) {
      expect(spec.props[prop]?.type, `${prop} must be an enum prop`).toBe("enum")
      expect(Object.keys(byValue).sort(), `variantStates.${prop}`).toEqual([...(spec.props[prop].values ?? [])].sort())
    }
  })

  test("compound variants name enum props and their values, each combination once", () => {
    const seen = new Set<string>()
    for (const { when } of spec.tokens.compoundVariants ?? []) {
      for (const [prop, value] of Object.entries(when)) {
        expect(spec.props[prop]?.type, `${prop} must be an enum prop`).toBe("enum")
        expect(spec.props[prop].values, prop).toContain(value)
      }
      const key = JSON.stringify(Object.entries(when).sort())
      expect(seen.has(key), `${key} is listed twice`).toBe(false)
      seen.add(key)
    }
  })

  test("a compound variant never sets a property that base or a single-prop variant also sets", () => {
    const single = [spec.tokens.base, ...Object.values(spec.tokens.variants ?? {}).flatMap((byValue) => Object.values(byValue))]
    for (const { when, bindings } of spec.tokens.compoundVariants ?? []) {
      for (const [part, props] of Object.entries(bindings)) {
        for (const property of Object.keys(props)) {
          for (const b of single) expect(b[part]?.[property], `${JSON.stringify(when)} ${part}.${property} is set twice`).toBeUndefined()
        }
      }
    }
  })

  test("a per-variant state never also sets the same property globally", () => {
    for (const byValue of Object.values(spec.tokens.variantStates ?? {})) {
      for (const states of Object.values(byValue)) {
        for (const [state, parts] of Object.entries(states)) {
          for (const [part, props] of Object.entries(parts)) {
            for (const property of Object.keys(props)) {
              expect(spec.tokens.states?.[state]?.[part]?.[property], `${state} ${part}.${property} is set twice`).toBeUndefined()
            }
          }
        }
      }
    }
  })

  test("enum defaults are one of their values", () => {
    for (const [name, prop] of Object.entries(spec.props)) {
      if (prop.type === "enum" && prop.default !== undefined) expect(prop.values, name).toContain(prop.default)
    }
  })

  test("text on a solid hue uses only the matching on-token, and no icon sits on a hue solid", () => {
    // DESIGN.md 5.2/5.3: text on color-<hue> only with color-text-on-<hue> (the solid Avatar), never an icon (there is
    // no color-icon-on-<hue>); status solids take only their own on-tokens.
    const solids = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"]
    for (const selection of combinations(spec)) {
      const rows = bindingsFor(spec, selection)
      const fill = rows
        .filter((b) => b.property === "background-color" && b.scope !== "disabled" && !TEXTLESS_SOLIDS[spec.name]?.has(b.part))
        .map((b) => b.token.slice("color-".length))
      for (const f of fill) {
        if (solids.includes(f)) {
          const fg = rows.filter((b) => b.property === "color" && b.scope !== "disabled")
          expect(fg.length, `${JSON.stringify(selection)} fills color-${f} with no text color`).toBeGreaterThan(0)
          for (const b of fg) expect(`${b.part} ${b.token}`, JSON.stringify(selection)).toBe(`root color-text-on-${f}`)
        }
        if (["danger", "success", "warning", "info"].includes(f)) {
          const fg = rows.filter((b) => (b.property === "color") && b.scope !== "disabled").map((b) => b.token)
          for (const t of fg) expect(t, JSON.stringify(selection)).toMatch(new RegExp(`^color-(text|icon)-on-${f}$`))
        }
      }
    }
  })
})

// Parts filled with a hue solid that never hold text or an icon, so the on-token rule has nothing to pair.
const TEXTLESS_SOLIDS: Record<string, Set<string>> = {
  // The off track of a Switch is color-gray under the raised thumb (DECISIONS 2026-10-20); its label sits beside it.
  switch: new Set(["root"]),
  // The status dot of a Badge is the only solid in it and holds nothing; the label keeps its soft pair.
  badge: new Set(["dot"]),
  // The count badge sits on the icon among the bar's own icon and label colors; its text is color-text-on-danger (BottomNav test).
  // The new-activity dot holds nothing either; it is a decorative mark the item's name reads out.
  "bottom-nav": new Set(["badge", "dot"]),
  // The dot marker of a Timeline event is a solid status color that holds nothing; the title keeps its primary text color.
  timeline: new Set(["dot"]),
}

test("no example only lists the values of an enum prop (the Variants section shows them)", () => {
  for (const { file, spec } of specs) {
    for (const e of spec.examples) expect(["Variants", "Sizes", "Colors"], `${file}: ${e.title}`).not.toContain(e.title)
  }
})

const pendingExampleFix = new Set(["otp-input.spec.json: Verification code"])

test("every example is JSX only, so no statement line renders as text in the preview", () => {
  const stray = specs.flatMap(({ file, spec }) =>
    spec.examples.filter((e) => parseJsx(e.code).some((node) => node.type === "text")).map((e) => `${file}: ${e.title}`)
  ).filter((example) => !pendingExampleFix.has(example))
  expect(stray).toEqual([])
})

test("no example passes label to Field (it has no label prop; use FieldLabel)", () => {
  const labelled = specs.flatMap(({ file, spec }) =>
    spec.examples.filter((e) => /<Field\s[^>]*\blabel=/.test(e.code)).map((e) => `${file}: ${e.title}`)
  ).filter((example) => !pendingExampleFix.has(example))
  expect(labelled).toEqual([])
})

test("a Button in an example uses a variant Button has", () => {
  const variants = specs.find(({ file }) => file === "button.spec.json")!.spec.props.variant.values!
  const unknown = specs.flatMap(({ file, spec }) =>
    spec.examples.flatMap((e) =>
      [...e.code.matchAll(/<Button\s[^>]*\bvariant="([^"]+)"/g)].filter(([, variant]) => !variants.includes(variant)).map(([, variant]) => `${file}: ${e.title}: ${variant}`)
    )
  )
  expect(unknown).toEqual([])
})
