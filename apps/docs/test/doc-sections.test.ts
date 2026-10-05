import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

import { exampleId, sectionsFor, variantId } from "@/lib/doc-sections"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const specsDir = path.join(repoRoot, "components")
const read = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(specsDir, `${name}.spec.json`), "utf8")) as ComponentSpec
const ids = (spec: ComponentSpec) => sectionsFor(spec).map((s) => s.id)

test("button has every section, variants nested by prop, examples nested by title", () => {
  const spec = read("button")
  const sections = sectionsFor(spec)
  expect(sections.map((s) => s.id)).toEqual(["preview", "usage", "variants", "examples", "guidelines", "props", "anatomy", "a11y", "install"])
  expect(sections.find((s) => s.id === "variants")!.children!.map((c) => c.id)).toEqual(["variants-variant", "variants-size"])
  expect(sections.find((s) => s.id === "examples")!.children!.map((c) => c.id)).toEqual(spec.examples.map((e) => exampleId(e.title)))
})

test("a component without visual enums has no variants section", () => {
  expect(sectionsFor(read("card")).map((s) => s.id)).not.toContain("variants")
})

// A real spec with every optional part emptied: no preview template, examples, guidelines, props, slots or anatomy.
const bare: ComponentSpec = { ...read("card"), name: "no-template", examples: [], guidelines: undefined, props: {}, slots: undefined, anatomy: {} }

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
