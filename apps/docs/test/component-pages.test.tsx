import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { controlsFor, hasPreview, propControls, previewCode, previewTree, defaultValues } from "@/lib/previews"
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

test("playground routes are gone; redirects live in next.config", () => {
  expect(fs.existsSync(path.join(repoRoot, "apps/docs/app/playground"))).toBe(false)
  const config = fs.readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8")
  expect(config).toContain("/playground")
  expect(config).toContain("/components/")
})
