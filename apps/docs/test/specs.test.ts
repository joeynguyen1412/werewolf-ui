import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import Ajv2020 from "ajv/dist/2020.js"

import type { ComponentSpec } from "@/lib/spec"
import { STATE_VARIANT, bindingsFor, boundStates } from "@/lib/spec"
import { buildTokens, repoRoot } from "./helpers/tokens"

const specDir = path.join(repoRoot, "components")
const schema = JSON.parse(fs.readFileSync(path.join(specDir, "spec.schema.json"), "utf8"))
const specFiles = fs.readdirSync(specDir).filter((f) => f.endsWith(".spec.json"))
const specs = specFiles.map((file) => ({ file, spec: JSON.parse(fs.readFileSync(path.join(specDir, file), "utf8")) as ComponentSpec }))

let tokens: { dark: Record<string, string>; light: Record<string, string> }
beforeAll(async () => {
  tokens = await buildTokens()
})

/** Every combination of the spec's variant props, e.g. [{ variant: "solid", size: "sm" }, ...]. */
function combinations(spec: ComponentSpec): Record<string, string>[] {
  return Object.keys(spec.tokens.variants ?? {}).reduce<Record<string, string>[]>(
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

test("there is at least one spec", () => {
  expect(specFiles).toContain("button.spec.json")
})

describe.each(specs)("$file", ({ file, spec }) => {
  test("validates against spec.schema.json", () => {
    const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema)
    const ok = validate(spec)
    expect(validate.errors ?? [], JSON.stringify(validate.errors, null, 2)).toEqual([])
    expect(ok).toBe(true)
  })

  test("name matches the file name", () => {
    expect(file).toBe(`${spec.name}.spec.json`)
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

  test("text on a solid hue uses only the matching on-status token", () => {
    // DESIGN.md 5.2/5.3: never put text or icons on color-<hue>; status solids take only their own on-token.
    const solids = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"]
    for (const selection of combinations(spec)) {
      const rows = bindingsFor(spec, selection)
      const fill = rows.filter((b) => b.property === "background-color" && b.scope !== "disabled").map((b) => b.token.slice("color-".length))
      for (const f of fill) {
        expect(solids, `${JSON.stringify(selection)} puts content on color-${f}`).not.toContain(f)
        if (["danger", "success", "warning"].includes(f)) {
          const fg = rows.filter((b) => (b.property === "color") && b.scope !== "disabled").map((b) => b.token)
          for (const t of fg) expect(t, JSON.stringify(selection)).toMatch(new RegExp(`^color-(text|icon)-on-${f}$`))
        }
      }
    }
  })
})

test("no example only lists the values of an enum prop (the Variants section shows them)", () => {
  for (const { file, spec } of specs) {
    for (const e of spec.examples) expect(["Variants", "Sizes", "Colors"], `${file}: ${e.title}`).not.toContain(e.title)
  }
})
