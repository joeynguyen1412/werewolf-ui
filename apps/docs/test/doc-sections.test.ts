import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { activeIndex } from "@/lib/active-heading"
import { sectionsFor } from "@/lib/doc-sections"
import { exampleId, variantId } from "@/lib/heading-ids"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const specsDir = path.join(repoRoot, "components")
const read = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(specsDir, `${name}.spec.json`), "utf8")) as ComponentSpec
const ids = (spec: ComponentSpec) => sectionsFor(spec).map((s) => s.id)

test("button has every section, variants nested by prop, examples nested by title", () => {
  const spec = read("button")
  const sections = sectionsFor(spec)
  expect(sections.map((s) => s.id)).toEqual(["preview", "usage", "support", "variants", "examples", "guidelines", "props", "anatomy", "a11y", "install"])
  expect(sections.find((s) => s.id === "variants")!.children!.map((c) => c.id)).toEqual(["variants-variant", "variants-size", "variants-shape"])
  expect(sections.find((s) => s.id === "examples")!.children!.map((c) => c.id)).toEqual(spec.examples.map((e) => exampleId(e.title)))
})

test("Platform support appears only for components with native support", () => {
  const specs = fs.readdirSync(specsDir).filter((f) => f.endsWith(".spec.json")).map((f) => read(f.replace(/\.spec\.json$/, "")))
  const native = specs.filter((spec) => spec.native?.status?.ios || spec.native?.status?.android)
  expect(native.length).toBeGreaterThan(0)
  for (const spec of native) expect(ids(spec)).toContain("support")
  for (const spec of specs.filter((s) => !native.includes(s))) expect(ids(spec)).not.toContain("support")
})

test("a component without visual enums has no variants section", () => {
  expect(sectionsFor(read("composer")).map((s) => s.id)).not.toContain("variants")
})

// A real spec with every optional part emptied: no preview template, examples, guidelines, props, slots or anatomy.
const bare: ComponentSpec = { ...read("card"), native: undefined, name: "no-template", examples: [], guidelines: undefined, props: {}, slots: undefined, anatomy: {} }

test("a spec without optional content gets only the sections every page has", () => {
  expect(ids(bare)).toEqual(["usage", "a11y", "install"])
  expect(ids({ ...bare, guidelines: { do: [], dont: [] } })).toEqual(["usage", "a11y", "install"])
})

test.each<[string, Partial<ComponentSpec>, string[]]>([
  ["a preview template", { name: "card" }, ["preview", "usage", "a11y", "install"]],
  ["an example", { examples: [{ title: "Default", code: "<Card />" }] }, ["usage", "examples", "a11y", "install"]],
  ["a do rule alone", { guidelines: { do: ["x"] } }, ["usage", "guidelines", "a11y", "install"]],
  ["a don't rule alone", { guidelines: { dont: ["x"] } }, ["usage", "guidelines", "a11y", "install"]],
  ["a prop and no slots", { props: { open: { type: "boolean", description: "x" } } }, ["usage", "props", "a11y", "install"]],
  ["a slot and no props", { slots: { content: { description: "x" } } }, ["usage", "props", "a11y", "install"]],
  ["an anatomy part", { anatomy: { root: "x" } }, ["usage", "anatomy", "a11y", "install"]],
])("%s adds its section", (_, patch, expected) => {
  expect(ids({ ...bare, ...patch })).toEqual(expected)
})

const allSpecs = fs
  .readdirSync(specsDir)
  .filter((f) => f.endsWith(".spec.json"))
  .map((f) => read(f.replace(/\.spec\.json$/, "")))

test.each(allSpecs.map((s) => [s.name, s] as const))("%s outline ids are unique and never end in -", (_, spec) => {
  const all = sectionsFor(spec).flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)])
  expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([])
  expect(all.filter((id) => id.endsWith("-"))).toEqual([])
})

test("ids are slugs", () => {
  expect(exampleId("As a link")).toBe("example-as-a-link")
  expect(variantId("size")).toBe("variants-size")
})

describe("activeIndex", () => {
  // Heading tops in px from the viewport top; a heading counts once it reaches the line under the sticky bar.
  test("the last heading at or above the line is current", () => {
    expect(activeIndex([-400, -20, 64, 500], 65, false)).toBe(2)
    expect(activeIndex([-400, 100, 500], 65, false)).toBe(0)
  })
  test("before the first heading reaches the line, the first is current", () => {
    expect(activeIndex([200, 600], 65, false)).toBe(0)
  })
  test("at the bottom of the page the last heading is current, even if it never reached the line", () => {
    expect(activeIndex([-900, 378, 755], 65, true)).toBe(2)
  })
  test("no headings gives -1", () => {
    expect(activeIndex([], 65, true)).toBe(-1)
  })
})
