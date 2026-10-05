import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/input.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Input, inputVariants } from "@/registry/werewolf/ui/input"

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const inputSpec = spec as ComponentSpec
const sizes = inputSpec.props.size.values as ("sm" | "md" | "lg")[]

describe("Input", () => {
  test("renders an input with the spec defaults", () => {
    const out = html(<Input placeholder="Email" />)
    expect(out).toMatch(/^<input /)
    expect(out).toContain('type="text"')
    expect(out).toContain('data-slot="input"')
    expect(out).toContain(`data-size="${inputSpec.props.size.default}"`)
    expect(out).toContain('placeholder="Email"')
  })

  test("keeps an explicit type", () => {
    expect(html(<Input type="email" />)).toContain('type="email"')
  })

  test("disabled uses the native attribute", () => {
    expect(html(<Input disabled />)).toMatch(/ disabled=""/)
  })

  test("aria-invalid is passed through", () => {
    expect(html(<Input aria-invalid />)).toMatch(/aria-invalid="true"/)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Input className="rounded-full" />))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-element")).toBe(false)
  })

  test("a focus ring that is actually visible", () => {
    const classes = classesOf(html(<Input />))
    expect(classes.has("focus-visible:focus-ring")).toBe(true)
    expect(classes.has("outline-none")).toBe(false)
    expect(classes.has("transition-colors")).toBe(false)
  })

  test("uses text-input so touch does not zoom on iOS Safari", () => {
    expect(classesOf(html(<Input />)).has("text-input")).toBe(true)
  })

  test("readonly uses the native attribute and stays focusable", () => {
    const out = html(<Input readOnly />)
    expect(out).toMatch(/ readOnly=""/)
    expect(out).not.toContain("tabindex")
  })

  test("no ::before hit area: <input> is a replaced element and cannot paint one", () => {
    expect(inputVariants().split(/\s+/).some((c) => c.startsWith("before:"))).toBe(false)
  })
})

describe("Input matches components/input.spec.json", () => {
  for (const size of sizes) {
    test(`size=${size} applies every bound token`, () => {
      const classes = new Set(inputVariants({ size }).split(/\s+/))
      const missing = bindingsFor(inputSpec, { size })
        .filter((b) => !classes.has(b.className))
        .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
      expect(missing).toEqual([])
    })
  }
})
