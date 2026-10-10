// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { LockSimpleIcon, MagnifyingGlassIcon } from "@phosphor-icons/react"

import spec from "../../../components/input.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Input, inputGroupVariants, inputIconClassName, inputInGroupClassName, inputVariants } from "@/registry/werewolf/ui/input"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const inputSpec = spec as ComponentSpec
const sizes = inputSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]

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

describe("Input with icons", () => {
  const search = <MagnifyingGlassIcon size={16} weight="regular" />
  const groupClasses = (markup: string) => new Set(markup.match(/<div[^>]*data-slot="input-group"[^>]*class="([^"]*)"/)?.[1].split(" "))

  test("without an icon there is no group", () => {
    expect(html(<Input />)).not.toContain("input-group")
  })

  test("a leading icon wraps the input in a group, icon first and hidden from screen readers", () => {
    const out = html(<Input id="q" placeholder="Search" leadingIcon={search} />)
    expect(out).toMatch(/^<div data-slot="input-group" data-size="md"/)
    expect(out).toMatch(/<span data-slot="input-icon" data-position="leading" aria-hidden="true"[^>]*><svg[^]*<\/span><input /)
    expect(out).toMatch(/<input data-slot="input" data-size="md" type="text"[^>]* id="q"[^>]* placeholder="Search"/)
  })

  test("a trailing icon comes after the input", () => {
    const out = html(<Input readOnly trailingIcon={<LockSimpleIcon size={16} weight="regular" />} />)
    expect(out).toMatch(/<input [^>]*\/><span data-slot="input-icon" data-position="trailing" aria-hidden="true"/)
  })

  test("className styles the field box, the group; every other prop goes to the input", () => {
    const out = html(<Input leadingIcon={search} className="rounded-full" disabled aria-invalid name="q" />)
    const group = groupClasses(out)
    expect(group.has("rounded-full")).toBe(true)
    expect(group.has("rounded-element")).toBe(false)
    expect(out).toMatch(/<input [^>]*disabled=""/)
    expect(out).toMatch(/<input [^>]*aria-invalid="true"/)
    expect(out).toMatch(/<input [^>]*name="q"/)
    expect(out).not.toMatch(/<div[^>]*(disabled|aria-invalid|name)=/)
  })

  test("the input inside draws no box: no fill, border, radius, padding or ring of its own", () => {
    const inner = inputInGroupClassName.split(/\s+/)
    expect(inner.filter((c) => /^(?:[^\s:]+:)*(?:bg-(?!transparent)|border|rounded|px-|py-|h-element|focus-ring)/.test(c))).toEqual([])
    expect(inner).toContain("bg-transparent")
    expect(inner).toContain("text-input")
    expect(inner).toContain("placeholder:text-text-secondary")
  })

  test("the group shows the input's states: focus ring, disabled look, danger border", () => {
    const group = inputGroupVariants().split(/\s+/)
    for (const c of ["has-focus-visible:focus-ring", "has-disabled:bg-background-disabled", "has-disabled:[&_svg]:text-icon-disabled", "has-aria-invalid:border-border-danger"]) {
      expect(group, c).toContain(c)
    }
    expect(group).not.toContain("transition-colors")
    expect(group.filter((c) => /^(?:[^\s:]+:)*(?:focus|focus-visible|focus-within|has-focus-visible|hover):border-/.test(c))).toEqual([])
  })

  test("icon size follows DESIGN.md 9.1: 16px in sm, md and lg, 20px in xl", () => {
    const icon = (size: (typeof sizes)[number]) => inputGroupVariants({ size }).split(/\s+/).filter((c) => c.startsWith("[&_svg:not"))
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    expect(icon("sm")).toEqual(["[&_svg:not([class*='size-'])]:size-4"])
    expect(icon("md")).toEqual(["[&_svg:not([class*='size-'])]:size-4"])
    expect(icon("lg")).toEqual(["[&_svg:not([class*='size-'])]:size-4"])
    expect(icon("xl")).toEqual(["[&_svg:not([class*='size-'])]:size-5"])
  })

  test("no ::before hit area on the group either: it is a text field, its target is the whole box", () => {
    expect(inputGroupVariants().split(/\s+/).some((c) => c.startsWith("before:"))).toBe(false)
    expect(inputIconClassName.split(/\s+/)).toContain("shrink-0")
  })

  test("a press on the icon focuses the input; a disabled input stays unfocused", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    // jsdom has no PointerEvent; React reads the event type, so a MouseEvent named pointerdown stands in.
    const press = (target: Element) =>
      act(() => {
        target.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }))
      })
    try {
      await act(async () => root.render(<Input id="q" leadingIcon={search} />))
      await press(container.querySelector('[data-slot="input-icon"]')!)
      expect(document.activeElement?.id).toBe("q")

      ;(document.activeElement as HTMLElement).blur()
      await act(async () => root.render(<Input id="q" disabled leadingIcon={search} />))
      await press(container.querySelector('[data-slot="input-icon"]')!)
      expect(document.activeElement?.id).not.toBe("q")
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })
})

// Classes that look like token utilities but have no spec binding, each with the reason. Anything else that sets a
// token-backed property must come from the spec, so the spec and the component can't drift in either direction.
const UNBOUND_ON_PURPOSE: Record<string, string> = {
  "disabled:border-transparent": "transparent is not a token; the disabled fill alone marks the field",
  "has-disabled:border-transparent": "same as disabled:border-transparent, on the group",
  "bg-transparent": "the input inside a group shows the group's fill; transparent is not a token",
  "h-full": "the input inside a group fills the group's height, which comes from size-element-*",
  "p-0": "the group owns the padding; zero has no spacing token",
}
const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/

// Which class string carries each part's bindings. The input inside a group only keeps text classes, so it is checked
// in the reverse direction (no unbound token class) but carries no part of its own.
type Size = (typeof sizes)[number]
const PART_CLASSES: Record<string, (size: Size) => string> = {
  root: (size) => inputVariants({ size }),
  placeholder: (size) => inputVariants({ size }),
  group: (size) => inputGroupVariants({ size }),
  groupIcon: (size) => inputGroupVariants({ size }),
}

describe("Input matches components/input.spec.json", () => {
  for (const size of sizes) {
    test(`size=${size} has no token class the spec doesn't bind`, () => {
      const bound = new Set(bindingsFor(inputSpec, { size }).map((b) => b.className))
      const all = new Set([...Object.values(PART_CLASSES).flatMap((f) => f(size).split(/\s+/)), ...inputInGroupClassName.split(/\s+/)])
      const extra = [...all].filter((c) => TOKEN_UTILITY.test(c) && !bound.has(c) && !(c in UNBOUND_ON_PURPOSE))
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
    const all = new Set([...sizes.flatMap((size) => Object.values(PART_CLASSES).flatMap((f) => f(size).split(/\s+/))), ...inputInGroupClassName.split(/\s+/)])
    for (const c of Object.keys(UNBOUND_ON_PURPOSE)) expect(all.has(c), c).toBe(true)
  })

  for (const size of sizes) {
    test(`size=${size} applies every bound token on its part`, () => {
      const missing = bindingsFor(inputSpec, { size })
        .filter((b) => !PART_CLASSES[b.part](size).split(/\s+/).includes(b.className))
        .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
      expect(missing).toEqual([])
    })
  }
})
