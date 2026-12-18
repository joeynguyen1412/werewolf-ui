// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/toggle-group.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { toggleVariants } from "@/registry/werewolf/ui/toggle"
import { ToggleGroup, ToggleGroupItem, toggleGroupIndicatorClassName } from "@/registry/werewolf/ui/toggle-group"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const groupSpec = spec as ComponentSpec

describe("ToggleGroup markup", () => {
  test("names the group and gives single items radio semantics with deselection support", () => {
    const out = renderToStaticMarkup(<ToggleGroup type="single" aria-label="Alignment" defaultValue="left"><ToggleGroupItem value="left">Left</ToggleGroupItem><ToggleGroupItem value="right">Right</ToggleGroupItem></ToggleGroup>)
    expect(out).toContain('role="radiogroup"')
    expect(out).toContain('aria-label="Alignment"')
    expect(out).toContain('role="radio" aria-checked="true"')
    expect(out).toContain('data-slot="toggle-group"')
    expect(out).toContain('data-slot="toggle-group-item"')
    expect(out).not.toContain("aria-pressed")
  })

  test("multiple selection uses independent pressed buttons", () => {
    const out = renderToStaticMarkup(<ToggleGroup type="multiple" aria-labelledby="format"><ToggleGroupItem value="bold">Bold</ToggleGroupItem></ToggleGroup>)
    expect(out).toContain('aria-labelledby="format"')
    expect(out).toContain('aria-pressed="false"')
  })

  test("group size and variant supply defaults while each item can override them", () => {
    const out = renderToStaticMarkup(<ToggleGroup type="multiple" aria-label="Format" variant="outline" size="lg"><ToggleGroupItem value="bold">Bold</ToggleGroupItem><ToggleGroupItem value="italic" size="sm" variant="default">Italic</ToggleGroupItem></ToggleGroup>)
    expect(out).toMatch(/data-slot="toggle-group-item" data-variant="outline" data-size="lg"/)
    expect(out).toMatch(/data-slot="toggle-group-item" data-variant="default" data-size="sm"/)
  })

  test("item styles and root spacing match spec bindings", () => {
    const indicatorClasses = new Set(toggleGroupIndicatorClassName.split(/\s+/))
    const normalizeMark = (className: string) => className.replace(/^data-\[state=on\]:/, "").replace(/^after:/, "")
    for (const size of ["sm", "md", "lg", "xl"] as const) {
      for (const variant of ["default", "outline"] as const) {
        const out = renderToStaticMarkup(<ToggleGroup type="multiple" aria-label="Format" size={size} variant={variant}><ToggleGroupItem value="bold">Bold</ToggleGroupItem></ToggleGroup>)
        const rootClasses = new Set(out.match(/class="([^"]*)"/)?.[1].split(/\s+/))
        const itemClasses = new Set(toggleVariants({ size, variant }).split(/\s+/))
        const bindings = bindingsFor(groupSpec, { size, variant })
        const missing = bindings.filter((binding) => {
          if (binding.part === "wrapper") return !rootClasses.has(binding.className)
          if (binding.part === "indicator") return !indicatorClasses.has(binding.className)
          if (binding.part === "mark") return !indicatorClasses.has(normalizeMark(binding.className))
          return !itemClasses.has(binding.className)
        })
        expect(missing).toEqual([])
        const bound = new Set(
          bindings.flatMap((binding) =>
            binding.part === "mark" ? [binding.className, normalizeMark(binding.className)] : [binding.className]
          )
        )
        const tokenUtility = /^(?:bg-(?:background|accent)|text-(?:text|icon|xs|sm|md|lg)|border(?:$|-border)|rounded-|font-(?:sans|medium)|(?:px|py|gap)-(?:xs|sm|md|lg|xl)|h-element|overlay-|focus-ring|duration-|ease-|scale-pressed|min-[hw]-\(--size-target-min\))/
        const undocumented = [...rootClasses, ...itemClasses, ...indicatorClasses].filter(
          (utility) => tokenUtility.test(utility.split(":").at(-1) ?? "") && !bound.has(utility)
        )
        expect(undocumented).toEqual([])
      }
    }
  })
})

describe("ToggleGroup interaction", () => {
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

  function item(value: string) {
    const node = [...container.querySelectorAll("button")].find((button) => button.textContent === value.toUpperCase())
    if (!node) throw new Error(`ToggleGroup item missing: ${value}`)
    return node
  }

  const items = <><ToggleGroupItem value="a">A</ToggleGroupItem><ToggleGroupItem value="b" disabled>B</ToggleGroupItem><ToggleGroupItem value="c">C</ToggleGroupItem></>

  async function key(value: string, key: string) {
    await act(async () => {
      item(value).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }

  test("one seat slides to the item the user picks in a single-choice group, and the picked item stops drawing its own", async () => {
    // jsdom has no layout: every item is 80px by 32px, placed 88px apart, so the group can measure the picked one.
    const LAYOUT = ["offsetLeft", "offsetTop", "offsetWidth", "offsetHeight", "offsetParent"] as const
    const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
    const isItem = (el: HTMLElement) => el.dataset.slot === "toggle-group-item"
    const indexOf = (el: HTMLElement) => [...(el.parentElement?.querySelectorAll('[data-slot="toggle-group-item"]') ?? [])].indexOf(el)
    const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
      offsetLeft: (el) => (isItem(el) ? 4 + indexOf(el) * 88 : 0),
      offsetTop: (el) => (isItem(el) ? 4 : 0),
      offsetWidth: (el) => (isItem(el) ? 80 : 0),
      offsetHeight: (el) => (isItem(el) ? 32 : 0),
      offsetParent: (el) => el.closest('[data-slot="toggle-group"]'),
    }
    for (const name of LAYOUT)
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) { return layout[name](this) } })
    try {
      await act(async () => root.render(<ToggleGroup type="single" aria-label="Alignment" defaultValue="a">{items}</ToggleGroup>))
      const group = container.querySelector('[data-slot="toggle-group"]')!
      const seat = () => container.querySelector<HTMLElement>('[data-slot="toggle-group-indicator"]')
      expect(group.hasAttribute("data-indicator")).toBe(true)
      expect(container.querySelectorAll('[data-slot="toggle-group-indicator"]')).toHaveLength(1)
      expect(seat()!.getAttribute("aria-hidden")).toBe("true")
      expect(seat()!.style.translate).toBe("4px 4px")
      expect(seat()!.style.width).toBe("80px")
      expect(seat()!.style.height).toBe("32px")
      expect(seat()!.style.transition).toBe("none")
      expect(item("a").className).toContain("in-data-indicator:data-[state=on]:enabled:bg-none")
      const first = seat()
      await act(async () => item("c").click())
      expect(seat()).toBe(first)
      expect(seat()!.style.translate).toBe("180px 4px")
      expect(seat()!.style.transition).toBe("")
      await act(async () => item("c").click())
      expect(seat()).toBeNull()
      expect(group.hasAttribute("data-indicator")).toBe(false)
    } finally {
      for (const [name, descriptor] of original) if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
    }
  })

  test("outline and multiple-choice groups keep each item's own fill and draw no sliding seat", async () => {
    await act(async () => root.render(<><ToggleGroup type="single" variant="outline" aria-label="Alignment" defaultValue="a">{items}</ToggleGroup><ToggleGroup type="multiple" aria-label="Format" defaultValue={["a", "c"]}>{items}</ToggleGroup></>))
    expect(container.querySelector('[data-slot="toggle-group-indicator"]')).toBeNull()
    for (const group of container.querySelectorAll('[data-slot="toggle-group"]')) expect(group.hasAttribute("data-indicator")).toBe(false)
  })

  test("single selection changes and can be cleared", () => {
    const changes: string[] = []
    act(() => root.render(<ToggleGroup type="single" aria-label="Alignment" defaultValue="a" onValueChange={(value) => changes.push(value)}>{items}</ToggleGroup>))
    act(() => item("c").click())
    expect(item("c").getAttribute("aria-checked")).toBe("true")
    expect(item("a").getAttribute("aria-checked")).toBe("false")
    act(() => item("c").click())
    expect(item("c").getAttribute("aria-checked")).toBe("false")
    expect(changes).toEqual(["c", ""])
  })

  test("multiple items toggle independently; disabled item never changes", () => {
    const changes: string[][] = []
    act(() => root.render(<ToggleGroup type="multiple" aria-label="Format" defaultValue={["a"]} onValueChange={(value) => changes.push(value)}>{items}</ToggleGroup>))
    act(() => item("b").click())
    act(() => item("c").click())
    expect(item("a").getAttribute("aria-pressed")).toBe("true")
    expect(item("c").getAttribute("aria-pressed")).toBe("true")
    act(() => item("a").click())
    expect(changes).toEqual([["a", "c"], ["c"]])
  })

  test("controlled group reports intent without changing until the owner updates", () => {
    const changes: string[][] = []
    act(() => root.render(<ToggleGroup type="multiple" aria-label="Format" value={["a"]} onValueChange={(value) => changes.push(value)}>{items}</ToggleGroup>))
    act(() => item("c").click())
    expect(changes).toEqual([["a", "c"]])
    expect(item("c").getAttribute("aria-pressed")).toBe("false")
    act(() => root.render(<ToggleGroup type="multiple" aria-label="Format" value={["c"]}>{items}</ToggleGroup>))
    expect(item("c").getAttribute("aria-pressed")).toBe("true")
  })

  test("horizontal arrows skip disabled items, wrap, and Home/End reach the ends", async () => {
    act(() => root.render(<ToggleGroup type="multiple" aria-label="Format">{items}</ToggleGroup>))
    act(() => item("a").focus())
    expect([...container.querySelectorAll("button")].filter((button) => button.tabIndex === 0)).toEqual([item("a")])
    await key("a", "ArrowRight")
    expect(document.activeElement).toBe(item("c"))
    await key("c", "ArrowRight")
    expect(document.activeElement).toBe(item("a"))
    await key("a", "End")
    expect(document.activeElement).toBe(item("c"))
    await key("c", "Home")
    expect(document.activeElement).toBe(item("a"))
    expect(item("a").getAttribute("aria-pressed")).toBe("false")
  })

  test("vertical orientation ignores horizontal arrows and honors loop=false", async () => {
    act(() => root.render(<ToggleGroup type="single" aria-label="Alignment" orientation="vertical" loop={false}>{items}</ToggleGroup>))
    act(() => item("a").focus())
    await key("a", "ArrowRight")
    expect(document.activeElement).toBe(item("a"))
    await key("a", "ArrowDown")
    expect(document.activeElement).toBe(item("c"))
    await key("c", "ArrowDown")
    expect(document.activeElement).toBe(item("c"))
    await key("c", "ArrowUp")
    expect(document.activeElement).toBe(item("a"))
  })

  test("RTL reverses horizontal navigation", async () => {
    act(() => root.render(<ToggleGroup type="multiple" aria-label="Format" dir="rtl" loop={false}>{items}</ToggleGroup>))
    act(() => item("a").focus())
    await key("a", "ArrowRight")
    expect(document.activeElement).toBe(item("a"))
    await key("a", "ArrowLeft")
    expect(document.activeElement).toBe(item("c"))
  })

  test("disabled group disables every item and forwards group and item refs", () => {
    const groupRef = React.createRef<HTMLDivElement>()
    const itemRef = React.createRef<HTMLButtonElement>()
    act(() => root.render(<ToggleGroup type="single" aria-label="Alignment" disabled defaultValue="a" ref={groupRef}><ToggleGroupItem value="a" ref={itemRef}>A</ToggleGroupItem></ToggleGroup>))
    expect(item("a").disabled).toBe(true)
    act(() => item("a").click())
    expect(item("a").getAttribute("aria-checked")).toBe("true")
    expect(groupRef.current).toBe(container.firstElementChild)
    expect(itemRef.current).toBe(item("a"))
  })
})

export function ToggleGroupTypeContracts() {
  return <>
    {/* @ts-expect-error groups must have an accessible name */}
    <ToggleGroup type="single" />
    {/* @ts-expect-error single values are strings */}
    <ToggleGroup type="single" aria-label="Alignment" value={["a"]} />
    {/* @ts-expect-error multiple values are arrays */}
    <ToggleGroup type="multiple" aria-label="Format" defaultValue="a" />
    {/* @ts-expect-error single callback receives a string */}
    <ToggleGroup type="single" aria-label="Alignment" onValueChange={(value: string[]) => value.join()} />
    {/* @ts-expect-error items need values */}
    <ToggleGroupItem>A</ToggleGroupItem>
    {/* @ts-expect-error icon items require labels */}
    <ToggleGroupItem value="a" iconOnly><svg /></ToggleGroupItem>
  </>
}
