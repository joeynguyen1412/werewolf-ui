import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

import { exampleId, sectionsFor, variantId } from "@/lib/doc-sections"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const read = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(repoRoot, "components", `${name}.spec.json`), "utf8")) as ComponentSpec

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

test("ids are slugs", () => {
  expect(exampleId("As a link")).toBe("example-as-a-link")
  expect(variantId("size")).toBe("variants-size")
})
