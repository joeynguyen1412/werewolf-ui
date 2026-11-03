import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { repoRoot } from "./helpers/tokens"

// Agents pick props from the registry description alone (llms.txt, the MCP list, the CLI catalog), so every
// value list a description names has to be the full enum from the component's spec: no missing size, no
// renamed value. "Sizes: sm, md, lg." on a component that also has xl sends agents to hand-roll the xl one.

type Item = { name: string; type: string; description?: string }
type SpecProp = { type: string; values?: string[] }
type Spec = { props?: Record<string, SpecProp> }

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as { items: Item[] }

// "Variants: solid, ghost." -> variant. Labels are plural in prose and singular as props.
const LABELS: Record<string, string> = {
  Variants: "variant",
  Sizes: "size",
  Shapes: "shape",
  Orientations: "orientation",
  Sides: "side",
  Tones: "tone",
}
const VALUE = String.raw`[a-z][a-z0-9-]*`
const LIST = String.raw`${VALUE}(?:,\s(?:or\s|and\s)?${VALUE})*`

const splitList = (list: string) => list.split(/,\s(?:or\s|and\s)?/).map((v) => v.trim())

// Every value list in a description, keyed by the prop it names: "Sizes: sm, md." and "size (sm, md)" and
// "mode: single, range".
function namedLists(description: string, props: Record<string, SpecProp>) {
  const lists: { prop: string; values: string[] }[] = []
  for (const [label, prop] of Object.entries(LABELS)) {
    for (const m of description.matchAll(new RegExp(String.raw`\b${label}:\s(${LIST})`, "g"))) {
      lists.push({ prop, values: splitList(m[1]) })
    }
  }
  for (const [prop, spec] of Object.entries(props)) {
    if (spec.type !== "enum") continue
    for (const m of description.matchAll(new RegExp(String.raw`\b${prop}(?::\s|\s\()(${LIST})`, "g"))) {
      lists.push({ prop, values: splitList(m[1]) })
    }
  }
  return lists
}

const uiItems = registry.items.filter((item) => item.type === "registry:ui")

test("every ui item has a description", () => {
  expect(uiItems.filter((item) => !item.description?.trim()).map((item) => item.name)).toEqual([])
})

describe.each(uiItems)("@werewolf/$name description", (item) => {
  const specPath = path.join(repoRoot, "components", `${item.name}.spec.json`)
  const spec = (fs.existsSync(specPath) ? JSON.parse(fs.readFileSync(specPath, "utf8")) : {}) as Spec
  const props = spec.props ?? {}

  test("names every value of each enum it lists, and only real ones", () => {
    for (const { prop, values } of namedLists(item.description ?? "", props)) {
      const enumProp = props[prop]
      expect(enumProp?.type, `${item.name}: the description lists ${prop} values but the spec has no ${prop} enum`).toBe("enum")
      expect(new Set(values), `${item.name}: ${prop} values in the description`).toEqual(new Set(enumProp.values))
    }
  })

  test("lists the variants and sizes the component has", () => {
    const lists = namedLists(item.description ?? "", props)
    for (const prop of ["variant", "size"]) {
      const enumProp = props[prop]
      if (enumProp?.type !== "enum" || (enumProp.values ?? []).length < 2) continue
      expect(lists.some((list) => list.prop === prop), `${item.name}: the description does not list its ${prop} values`).toBe(true)
    }
  })
})
