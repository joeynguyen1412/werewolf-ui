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
