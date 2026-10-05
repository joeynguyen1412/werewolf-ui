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

  test("readonly and invalid have no hover or read-only restyle (DECISIONS: no hover border change)", () => {
    for (const size of sizes) {
      const classes = inputVariants({ size }).split(/\s+/)
      expect(classes.filter((c) => /(^|:)(hover|read-only|group-hover|peer-hover):/.test(c)), size).toEqual([])
    }
  })

  test("the danger border survives focus: no focus or hover class sets a border color", () => {
    const classes = inputVariants().split(/\s+/)
    expect(classes.filter((c) => /^(?:[^\s:]+:)*(?:focus|focus-visible|focus-within|hover):border-/.test(c))).toEqual([])
    expect(classes).toContain("aria-invalid:border-border-danger")
  })

  test("no ::before hit area: <input> is a replaced element and cannot paint one", () => {
    expect(inputVariants().split(/\s+/).some((c) => c.startsWith("before:"))).toBe(false)
  })
})

// Classes that look like token utilities but have no spec binding, each with the reason. Anything else that sets a
// token-backed property must come from the spec, so the spec and the component can't drift in either direction.
const UNBOUND_ON_PURPOSE: Record<string, string> = {
  "disabled:border-transparent": "transparent is not a token; the disabled fill alone marks the field",
}
const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/

describe("Input matches components/input.spec.json", () => {
  for (const size of sizes) {
    test(`size=${size} has no token class the spec doesn't bind`, () => {
      const bound = new Set(bindingsFor(inputSpec, { size }).map((b) => b.className))
      const extra = inputVariants({ size })
        .split(/\s+/)
        .filter((c) => TOKEN_UTILITY.test(c) && !bound.has(c) && !(c in UNBOUND_ON_PURPOSE))
      expect(extra, "add a binding to input.spec.json or list it in UNBOUND_ON_PURPOSE with a reason").toEqual([])
    })
  }

  test("the reverse check would catch a drifted class", () => {
    for (const c of ["hover:border-border-strong", "bg-background-surface", "read-only:hover:bg-background-sunken", "rounded-full", "border"]) {
      expect(TOKEN_UTILITY.test(c), c).toBe(true)
    }
    for (const c of ["flex", "w-full", "min-w-0", "outline-hidden", "transition-[color,background-color,border-color]"]) {
      expect(TOKEN_UTILITY.test(c), c).toBe(false)
    }
  })

  test("every allowed exception is still in the component", () => {
    const all = new Set(sizes.flatMap((size) => inputVariants({ size }).split(/\s+/)))
    for (const c of Object.keys(UNBOUND_ON_PURPOSE)) expect(all.has(c), c).toBe(true)
  })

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
