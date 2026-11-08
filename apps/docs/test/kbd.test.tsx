// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/kbd.spec.json"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button } from "@/registry/werewolf/ui/button"
import { Kbd, KbdGroup, kbdGroupClassName, kbdVariants } from "@/registry/werewolf/ui/kbd"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
// JSON imports widen literals; the shared schema tests validate this local spec.
const kbdSpec = spec as ComponentSpec
const sizes = ["sm", "md"] as const
const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Kbd", () => {
  test("renders a native, unfocusable keyboard hint with the defaults", () => {
    const out = html(<Kbd aria-label="Command">⌘</Kbd>)
    expect(out).toMatch(/^<kbd /)
    expect(out).toContain('data-slot="kbd"')
    expect(out).toContain('data-size="md"')
    expect(out).toContain('aria-label="Command"')
    expect(out).not.toContain("tabindex")
    expect(out).not.toContain("role=")
  })

  test("groups separate keys and forwards native attributes", () => {
    const out = html(<KbdGroup aria-label="Command K" id="search-shortcut"><Kbd>⌘</Kbd><Kbd>K</Kbd></KbdGroup>)
    expect(out).toMatch(/^<span data-slot="kbd-group"/)
    expect(out.match(/<kbd /g)).toHaveLength(2)
    expect(out).toContain('aria-label="Command K"')
    expect(out).toContain('id="search-shortcut"')
  })

  test("forwards both refs to their native elements", () => {
    const wrapper = document.createElement("div")
    const root = createRoot(wrapper)
    const keyRef = React.createRef<HTMLElement>()
    const groupRef = React.createRef<HTMLSpanElement>()
    act(() => root.render(<KbdGroup ref={groupRef}><Kbd ref={keyRef}>K</Kbd></KbdGroup>))
    expect(keyRef.current?.tagName).toBe("KBD")
    expect(groupRef.current?.tagName).toBe("SPAN")
    act(() => root.unmount())
  })

  test("className overrides a token class", () => {
    const out = html(<Kbd className="rounded-full">K</Kbd>)
    expect(out).toContain("rounded-full")
    expect(out).not.toContain("rounded-inner")
  })
})

describe("Kbd spec", () => {
  test("examples survive printing without losing text spacing", () => {
    for (const example of kbdSpec.examples) {
      const parsed = parseJsx(example.code)
      expect(parseJsx(printJsx(parsed))).toEqual(parsed)
    }
  })

  test.each(sizes)("size=%s applies every bound token", (size) => {
    const classes: Record<string, Set<string>> = { root: new Set(kbdVariants({ size }).split(/\s+/)), group: new Set(kbdGroupClassName.split(/\s+/)) }
    for (const binding of bindingsFor(kbdSpec, { size })) expect(classes[binding.part].has(binding.className), `${binding.part}.${binding.property}`).toBe(true)
  })

  test.each(sizes)("size=%s has compact dimensions and no unbound token class", (size) => {
    const bound = new Set(bindingsFor(kbdSpec, { size }).map((binding) => binding.className))
    const classes = [...kbdVariants({ size }).split(/\s+/), ...kbdGroupClassName.split(/\s+/)]
    const dimensions = classes.filter((className) => /^(h|min-w)-/.test(className))
    expect(dimensions).toEqual(size === "sm" ? ["h-inline-xs", "min-w-inline-xs"] : ["h-inline-sm", "min-w-inline-sm"])
    expect(classes.filter((className) => TOKEN_UTILITY.test(className) && !bound.has(className) && !dimensions.includes(className))).toEqual([])
  })

  test("all shortcut examples have readable names and run in the JSX subset", () => {
    for (const example of kbdSpec.examples) {
      const out = html(<>{renderJsx(parseJsx(example.code), { components: { Kbd, KbdGroup, Button } })}</>)
      expect(out).toContain('data-slot="kbd-group"')
      expect(out).toMatch(/aria-label="(Command|Control)"/)
    }
  })
})
