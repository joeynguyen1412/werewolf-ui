// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/toggle.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Toggle, toggleVariants } from "@/registry/werewolf/ui/toggle"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const toggleSpec = spec as ComponentSpec
const sizes = ["sm", "md", "lg", "xl"] as const
const variants = ["default", "outline"] as const
const tokenUtility = /^(?:bg-(?:background-|accent)|text-(?:text-|icon-|sm$|md$|lg$)|border-border|rounded-element$|font-(?:sans|medium)$|h-element-|gap-(?:xs|sm)$|px-(?:md|lg|xl)$|duration-fast$|ease-standard$|overlay-(?:hover|pressed)$|focus-ring$|scale-pressed$|min-[hw]-\(--size-target-min\)$)/

describe("Toggle markup and styles", () => {
  test("defaults to a named button that does not submit its enclosing form", () => {
    const out = renderToStaticMarkup(<Toggle>Bold</Toggle>)
    expect(out).toContain('type="button"')
    expect(out).toContain('aria-pressed="false"')
    expect(out).toContain('data-slot="toggle"')
    expect(out).toContain('data-variant="default"')
    expect(out).toContain('data-size="md"')
    expect(out).toContain('data-state="off"')
  })

  test("retains explicit native attributes, icon label and caller class overrides", () => {
    const out = renderToStaticMarkup(<Toggle type="submit" iconOnly aria-label="Bold" id="bold" className="rounded-full"><svg /></Toggle>)
    expect(out).toContain('type="submit"')
    expect(out).toContain('aria-label="Bold"')
    expect(out).toContain('id="bold"')
    expect(out).toContain("rounded-full")
    expect(out).not.toContain("rounded-element")
    expect(out).toContain("aspect-square px-0")
  })

  test("outline is a raised key like Button secondary and lies flat when disabled", () => {
    const outline = toggleVariants({ variant: "outline" }).split(/\s+/)
    expect(outline).toEqual(expect.arrayContaining(["border-border", "bg-background-raised", "bevel-raised", "shadow-low", "disabled:bg-none", "disabled:shadow-none", "disabled:inset-shadow-none"]))
    expect(outline).not.toContain("bg-background-surface")
    expect(toggleVariants({ variant: "default" }).split(/\s+/)).not.toContain("shadow-low")
  })

  test("selection uses the soft accent pair and disabled selection keeps disabled colors", () => {
    const classes = toggleVariants().split(/\s+/)
    expect(classes).toEqual(expect.arrayContaining([
      "data-[state=on]:bg-accent-muted", "data-[state=on]:text-text-on-muted", "data-[state=on]:[&_svg]:text-icon-accent",
      "disabled:bg-background-disabled", "disabled:text-text-disabled", "disabled:[&_svg]:text-icon-disabled",
      "data-[state=on]:disabled:bg-background-disabled", "data-[state=on]:disabled:text-text-disabled", "data-[state=on]:disabled:[&_svg]:text-icon-disabled",
      "hover:overlay-hover", "active:overlay-pressed", "focus-visible:focus-ring",
      "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)",
    ]))
    expect(classes).not.toContain("transition-colors")
  })

  for (const variant of variants) {
    test.each(sizes)(`${variant}, size=%s binds every spec token`, (size) => {
      const classes = new Set(toggleVariants({ variant, size }).split(/\s+/))
      const missing = bindingsFor(toggleSpec, { variant, size }).filter((binding) => !classes.has(binding.className))
      expect(missing).toEqual([])
      const bound = new Set(bindingsFor(toggleSpec, { variant, size }).map((binding) => binding.className))
      const undocumented = [...classes].filter((className) => tokenUtility.test(className.split(":").at(-1) ?? "") && !bound.has(className))
      expect(undocumented).toEqual([])
    })
  }

  test("the spec lists the same four sizes", () => {
    expect(toggleSpec.props.size.values).toEqual([...sizes])
  })

  test("icons follow control size: 16px in sm, md and lg, 20px in xl", () => {
    expect(toggleVariants({ size: "sm" })).toContain("[&_svg:not([class*='size-'])]:size-icon-md")
    expect(toggleVariants({ size: "md" })).toContain("[&_svg:not([class*='size-'])]:size-icon-md")
    expect(toggleVariants({ size: "lg" })).toContain("[&_svg:not([class*='size-'])]:size-icon-md")
    expect(toggleVariants({ size: "xl" })).toContain("[&_svg:not([class*='size-'])]:size-icon-lg")
  })
})

describe("Toggle interaction", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  function button() {
    const node = container.querySelector("button")
    if (!node) throw new Error("Toggle button missing")
    return node
  }

  test("uncontrolled selection starts from defaultPressed and changes once per click", () => {
    const changes: boolean[] = []
    act(() => root.render(<Toggle defaultPressed onPressedChange={(pressed) => changes.push(pressed)}>Bold</Toggle>))
    expect(button().getAttribute("aria-pressed")).toBe("true")
    act(() => button().click())
    expect(button().getAttribute("aria-pressed")).toBe("false")
    act(() => button().click())
    expect(button().getAttribute("aria-pressed")).toBe("true")
    expect(changes).toEqual([false, true])
  })

  test("controlled selection reports intent and waits for owner update", () => {
    const changes: boolean[] = []
    act(() => root.render(<Toggle pressed={false} onPressedChange={(pressed) => changes.push(pressed)}>Bold</Toggle>))
    act(() => button().click())
    expect(changes).toEqual([true])
    expect(button().getAttribute("aria-pressed")).toBe("false")
    act(() => root.render(<Toggle pressed onPressedChange={(pressed) => changes.push(pressed)}>Bold</Toggle>))
    expect(button().getAttribute("aria-pressed")).toBe("true")
  })

  test("disabled prevents selection and focus; ref forwards to the button", () => {
    const ref = React.createRef<HTMLButtonElement>()
    const onPressedChange = () => { throw new Error("Disabled toggle changed") }
    act(() => root.render(<Toggle disabled defaultPressed ref={ref} onPressedChange={onPressedChange}>Bold</Toggle>))
    act(() => button().click())
    expect(button().disabled).toBe(true)
    expect(button().getAttribute("aria-pressed")).toBe("true")
    expect(ref.current).toBe(button())
  })

  test("prevents accidental form submission", () => {
    let submissions = 0
    act(() => root.render(<form onSubmit={(event) => { event.preventDefault(); submissions += 1 }}><Toggle>Bold</Toggle></form>))
    act(() => button().click())
    expect(submissions).toBe(0)
  })
})

export function ToggleTypeContracts() {
  return <>
    {/* @ts-expect-error iconOnly needs an accessible label */}
    <Toggle iconOnly><svg /></Toggle>
    <Toggle iconOnly aria-label="Bold"><svg /></Toggle>
  </>
}
