import { describe, expect, test } from "vitest"

import spec from "../../../components/card.spec.json"
import { controlsFor, defaultValues, previewCode, previewTree, variantTrees } from "@/lib/previews"
import type { ComponentSpec } from "@/lib/spec"

const cardSpec = spec as ComponentSpec
const defaults = () => defaultValues(controlsFor(cardSpec))

describe("Card preview follows the props panel", () => {
  test("the panel offers variant and size", () => {
    const names = controlsFor(cardSpec).map((c) => c.name)
    expect(names).toContain("variant")
    expect(names).toContain("size")
  })

  test("variant and size reach the Card in the preview code", () => {
    const code = previewCode(previewTree(cardSpec, { ...defaults(), variant: "sunken", size: "sm" }))
    expect(code).toContain('<Card variant="sunken" size="sm">')
  })

  test("defaults print no props on Card", () => {
    expect(previewCode(previewTree(cardSpec, defaults()))).toContain("<Card>")
  })

  test("the Variants section shows a different Card for each value", () => {
    for (const prop of ["variant", "size"]) {
      const codes = variantTrees(cardSpec, prop).map((v) => previewCode(v.tree))
      expect(new Set(codes).size).toBe(codes.length)
    }
  })
})
