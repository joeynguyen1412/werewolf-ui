// @vitest-environment jsdom
// Markup and token bindings, then toggling in jsdom. Checklist: WAI-ARIA APG switch pattern.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/switch.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { choiceLabelClassName, labelDescriptionClassName, labelRowClassName, labelRowTextClassName, labelRowSizeClassName } from "@/registry/werewolf/ui/label"
import { Switch, switchThumbVariants, switchVariants } from "@/registry/werewolf/ui/switch"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const switchSpec = spec as ComponentSpec
type Size = "md" | "lg" | "xl"
const sizes = switchSpec.props.size.values as Size[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string, slot: string) => new Set(markup.match(new RegExp(`data-slot="${slot}"[^>]*class="([^"]*)"`))![1].split(" "))
const classesOfTag = (markup: string, tag: string) => new Set(markup.match(new RegExp(`<${tag}[^>]*class="([^"]*)"`))![1].split(" "))

// On mouse, then on touch, from the token values in DESIGN.md 9: size-element-md|lg|xl, border-width 1px,
// spacing-xs 4px. Track width, track height, thumb, thumb offset when on.
const MOUSE = { md: 32, lg: 36, xl: 44 }
const TOUCH = { md: 36, lg: 44, xl: 48 }
const geometry = (element: number) => {
  const border = 1
  const xs = 4
  const height = element / 2 + 2 * border
  const thumb = element / 2 - xs
  return { width: element, height, thumb, off: xs / 2, on: element / 2 - 2 * border + xs / 2 }
}
// Evaluates one of the component's calc() classes for a given element size, the way the browser would.
const evaluate = (cls: string, element: number) => {
  const expr = cls
    .match(/\[calc\((.*)\)\]$/)![1]
    .replace(/var\(--size-element-(md|lg|xl)\)/g, String(element))
    .replace(/var\(--border-width\)/g, "1")
    .replace(/var\(--spacing-xs\)/g, "4")
  expect(expr, cls).toMatch(/^[\d+\-*/. ()]+$/)
  return Function(`return (${expr})`)() as number
}

describe("Switch markup", () => {
  test("a switch button, off, with its thumb", () => {
    const out = html(<Switch aria-label="Dark mode" />)
    expect(out).toMatch(/^<button type="button" role="switch" aria-checked="false"/)
    expect(out).toContain('data-slot="switch-thumb"')
    expect(out).toContain('data-size="lg"')
  })

  test("label and description share the LabelRow: the label points at the switch, the description is linked", () => {
    const out = html(<Switch size="md" label="Email notifications" description="When someone mentions you." />)
    const id = out.match(/role="switch"[^>]* id="([^"]+)"/)![1]
    const described = out.match(/role="switch"[^>]* aria-describedby="([^"]+)"/)![1]
    expect(out).toMatch(new RegExp(`^<div data-slot="label-row" class="${labelRowClassName}">`))
    expect(out).toMatch(new RegExp(`<label[^>]* for="${id}">Email notifications</label>`))
    expect(out).toContain(`id="${described}" class="${labelDescriptionClassName}">When someone mentions you.</p>`)
  })

  test("a muted thumb on a recessed track when off, bright knob on luminous accent track when on; disabled flattens the thumb", () => {
    const thumb = switchThumbVariants().split(" ")
    for (const c of ["bg-current", "text-text-tertiary", "shadow-low", "data-[state=checked]:bg-background-knob", "data-[state=checked]:shadow-med", "data-disabled:bg-current", "data-disabled:text-icon-disabled", "data-disabled:shadow-none"]) {
      expect(thumb, c).toContain(c)
    }
    const track = switchVariants().split(" ")
    for (const c of ["bg-background-track", "border-transparent", "aria-checked:border-transparent", "aria-checked:hover:border-transparent", "shadow-inset", "aria-checked:surface-heat-track", "aria-checked:glow-accent", "disabled:bg-background-disabled", "disabled:text-icon-disabled"]) {
      expect(track, c).toContain(c)
    }
  })

  test.each(sizes)("size=%s: data-size, a track as wide as size-element-* and the thumb from the same token", (size) => {
    const out = html(<Switch size={size} aria-label="Dark mode" />)
    expect(out).toContain(`data-size="${size}"`)
    const track = classesOf(out, "switch")
    expect(track).toContain(`w-element-${size}`)
    expect(track).toContain(`h-[calc(var(--size-element-${size})/2+2*var(--border-width))]`)
    const thumb = classesOf(out, "switch-thumb")
    expect(thumb).toContain(`size-[calc(var(--size-element-${size})/2-var(--spacing-xs))]`)
    // No hardcoded px and no numeric size steps: every dimension reads a token.
    for (const c of [...switchVariants({ size }).split(" "), ...switchThumbVariants({ size }).split(" ")]) {
      expect(c, c).not.toMatch(/\d+px|^(?:[\w-]+:)*-?(?:h|w|size|translate-x)-\d/)
    }
  })

  test.each(sizes)("size=%s: the thumb keeps 2px from the inner edge at both ends, on mouse and on touch", (size) => {
    const trackHeight = switchVariants({ size }).split(" ").find((c) => c.startsWith("h-["))!
    const thumbClasses = switchThumbVariants({ size }).split(" ")
    const thumbSize = thumbClasses.find((c) => c.startsWith("size-["))!
    const off = thumbClasses.find((c) => c.startsWith("translate-x-["))!
    const on = thumbClasses.find((c) => c.startsWith("data-[state=checked]:translate-x-["))!
    for (const element of [MOUSE[size], TOUCH[size]]) {
      const want = geometry(element)
      expect(evaluate(trackHeight, element)).toBe(want.height)
      expect(evaluate(thumbSize, element)).toBe(want.thumb)
      expect(evaluate(off, element)).toBe(want.off)
      expect(evaluate(on, element)).toBe(want.on)
      // Inside the 1px border: 2px before the thumb when off, 2px after it when on.
      expect(want.off).toBe(2)
      expect(want.width - 2 - (want.on + want.thumb)).toBe(2)
      expect(want.height - 2 - want.thumb).toBe(4)
    }
  })

  test("the sizes on mouse: md 32 by 18 (thumb 12), lg 36 by 20 (14), xl 44 by 24 (18)", () => {
    expect(geometry(MOUSE.md)).toMatchObject({ width: 32, height: 18, thumb: 12, on: 16 })
    expect(geometry(MOUSE.lg)).toMatchObject({ width: 36, height: 20, thumb: 14, on: 18 })
    expect(geometry(MOUSE.xl)).toMatchObject({ width: 44, height: 24, thumb: 18, on: 22 })
  })

  test("the sizes on touch: md 36 by 20, lg 44 by 24, xl 48 by 26", () => {
    expect(geometry(TOUCH.md)).toMatchObject({ width: 36, height: 20, thumb: 14 })
    expect(geometry(TOUCH.lg)).toMatchObject({ width: 44, height: 24, thumb: 18 })
    expect(geometry(TOUCH.xl)).toMatchObject({ width: 48, height: 26, thumb: 20 })
  })

  test.each(sizes)("size=%s: in a right-to-left page the thumb starts at the right and travels left", (size) => {
    const thumb = switchThumbVariants({ size }).split(" ")
    const off = thumb.find((c) => c.startsWith("translate-x-["))!
    const on = thumb.find((c) => c.startsWith("data-[state=checked]:translate-x-["))!
    expect(thumb).toContain(`rtl:-${off}`)
    expect(thumb).toContain(`rtl:data-[state=checked]:-${on.slice("data-[state=checked]:".length)}`)
  })

  test.each(sizes)("size=%s: focus ring, hover, checked, disabled and invalid classes are the same at every size", (size) => {
    const track = switchVariants({ size }).split(" ")
    for (const c of [
      "focus-visible:focus-ring",
      "outline-hidden",
      "hover:overlay-hover",
      "aria-checked:surface-heat-track",
      "aria-checked:hover:overlay-hover-on-accent",
      "disabled:bg-background-disabled",
      "disabled:pointer-events-none",
      "aria-invalid:border-border-danger",
      "before:min-h-(--size-target-min)",
      "before:min-w-(--size-target-min)",
    ]) {
      expect(track, c).toContain(c)
    }
    expect(switchThumbVariants({ size }).split(" ")).toContain("motion-safe:transition-[transform,background-color]")
  })

  test.each(sizes)("size=%s: the label and description step with the size (xl keeps lg's text); md matches Checkbox and RadioGroup", (size) => {
    const out = html(<Switch size={size} label="Email notifications" description="When someone mentions you." />)
    const want = { md: "text-sm", lg: "text-sm", xl: "text-sm" }[size]
    for (const classes of [classesOf(out, "label-row"), classesOfTag(out, "label"), classesOf(out, "label-description")]) {
      expect(classes).toContain(want)
      for (const other of ["text-xs", "text-sm", "text-md"].filter((c) => c !== want)) expect(classes).not.toContain(other)
    }
    if (size === "md") {
      expect(out).toMatch(new RegExp(`^<div data-slot="label-row" class="${labelRowClassName}">`))
      expect(out).toContain(`class="${choiceLabelClassName}"`)
      expect(out).toContain(`class="${labelDescriptionClassName}"`)
    }
  })

  test("no size is lg", () => {
    expect(html(<Switch aria-label="A" />)).toBe(html(<Switch size="lg" aria-label="A" />))
    expect(html(<Switch label="A" description="B" id="x" />)).toBe(html(<Switch size="lg" label="A" description="B" id="x" />))
    expect(labelRowSizeClassName.md).toBe("")
  })

  test("the thumb slides only with motion allowed", () => {
    const thumb = switchThumbVariants().split(" ")
    expect(thumb).toContain("motion-safe:transition-[transform,background-color]")
    expect(thumb.filter((c) => c.startsWith("transition"))).toEqual([])
  })

  test("a track shorter than 24px still has a size-target-min hit area", () => {
    expect(switchVariants().split(" ")).toEqual(expect.arrayContaining(["before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]))
  })
})

describe("Switch in the browser", () => {
  let container: HTMLDivElement
  let root: Root
  let changes: boolean[]

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    changes = []
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const track = () => container.querySelector('[role="switch"]') as HTMLButtonElement

  test("a press toggles it and reports the new state; the thumb follows", () => {
    act(() => root.render(<Switch aria-label="Dark mode" onCheckedChange={(c) => changes.push(c)} />))
    act(() => track().click())
    expect(track().getAttribute("aria-checked")).toBe("true")
    expect(container.querySelector('[data-slot="switch-thumb"]')!.getAttribute("data-state")).toBe("checked")
    expect(changes).toEqual([true])
  })

  test("a press on the label toggles it; the name is the label alone", () => {
    act(() => root.render(<Switch label="Dark mode" description="Follows your system at night." />))
    expect([...track().labels!].map((l) => l.textContent)).toEqual(["Dark mode"])
    act(() => container.querySelector("label")!.click())
    expect(track().getAttribute("aria-checked")).toBe("true")
  })

  test("disabled can't be toggled and dims the label", () => {
    act(() => root.render(<Switch label="Two-factor" disabled />))
    act(() => track().click())
    expect(track().getAttribute("aria-checked")).toBe("false")
    expect(container.querySelector("label")!.hasAttribute("data-disabled")).toBe(true)
  })

  test("inside a form, a hidden input carries name and value while it is on", () => {
    act(() =>
      root.render(
        <form>
          <Switch aria-label="Webhook" name="webhook" value="enabled" defaultChecked />
        </form>
      )
    )
    expect(new FormData(container.querySelector("form")!).get("webhook")).toBe("enabled")
  })
})

describe("Switch matches components/switch.spec.json", () => {
  test("the spec lists md, lg and xl, lg by default: there is no smaller size", () => {
    expect(sizes).toEqual(["md", "lg", "xl"])
    expect(switchSpec.props.size.default).toBe("lg")
  })

  test.each(sizes)("size=%s applies every bound token", (size) => {
    const out = html(<Switch size={size} label="Email notifications" description="When someone mentions you." />)
    const track = classesOf(out, "switch")
    const byPart: Record<string, Set<string>> = {
      root: track,
      thumb: classesOf(out, "switch-thumb"),
      hitArea: track,
      row: classesOf(out, "label-row"),
      text: new Set(labelRowTextClassName.split(" ")),
      label: classesOfTag(out, "label"),
      description: classesOf(out, "label-description"),
    }
    const missing = bindingsFor(switchSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example names the switch with label or aria-label", () => {
    for (const example of switchSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const tag = out.match(/<button[^>]*role="switch"[^>]*>/)![0]
      const id = tag.match(/ id="([^"]+)"/)?.[1]
      expect(/ aria-label="[^"]+"/.test(tag) || (!!id && out.includes(`for="${id}"`)), example.title).toBe(true)
    }
  })
})

// Type check only (tsc): a description is a second line under a label, so it needs one.
export function SwitchDescriptionNeedsALabel() {
  return (
    <>
      {/* @ts-expect-error description requires label */}
      <Switch description="When someone mentions you." aria-label="Email" />
      <Switch label="Email notifications" description="When someone mentions you." />
    </>
  )
}
