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
import { labelDescriptionClassName, labelRowClassName } from "@/registry/werewolf/ui/label"
import { Switch, switchThumbVariants, switchVariants } from "@/registry/werewolf/ui/switch"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const switchSpec = spec as ComponentSpec
type Size = "sm" | "md"
const sizes = switchSpec.props.size.values as Size[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Switch markup", () => {
  test("a switch button, off, with its thumb", () => {
    const out = html(<Switch aria-label="Dark mode" />)
    expect(out).toMatch(/^<button type="button" role="switch" aria-checked="false"/)
    expect(out).toContain('data-slot="switch-thumb"')
    expect(out).toContain('data-size="md"')
  })

  test("label and description share the LabelRow: the label points at the switch, the description is linked", () => {
    const out = html(<Switch label="Email notifications" description="When someone mentions you." />)
    const id = out.match(/role="switch"[^>]* id="([^"]+)"/)![1]
    const described = out.match(/role="switch"[^>]* aria-describedby="([^"]+)"/)![1]
    expect(out).toMatch(new RegExp(`^<div data-slot="label-row" class="${labelRowClassName}">`))
    expect(out).toMatch(new RegExp(`<label[^>]* for="${id}">Email notifications</label>`))
    expect(out).toContain(`id="${described}" class="${labelDescriptionClassName}">When someone mentions you.</p>`)
  })

  test("the thumb is bg-current, so it takes the track's icon color: secondary off, on-accent on, disabled", () => {
    expect(switchThumbVariants().split(" ")).toContain("bg-current")
    const track = switchVariants().split(" ")
    for (const c of ["text-icon-secondary", "aria-checked:text-icon-on-accent", "disabled:text-icon-disabled", "aria-checked:disabled:text-icon-disabled"]) {
      expect(track, c).toContain(c)
    }
  })

  test("the thumb keeps 2px from the inner edge at both ends, per size", () => {
    // md: 36px track with a 1px border is 34px inside; a 14px thumb at 2px slides to 34 - 14 - 2 = 18px (translate-x-4.5).
    expect(switchVariants({ size: "md" }).split(" ")).toEqual(expect.arrayContaining(["w-9", "h-5"]))
    expect(switchThumbVariants({ size: "md" }).split(" ")).toEqual(expect.arrayContaining(["size-3.5", "translate-x-0.5", "data-[state=checked]:translate-x-4.5"]))
    // sm: 28px track, 26px inside; a 10px thumb slides to 26 - 10 - 2 = 14px (translate-x-3.5).
    expect(switchVariants({ size: "sm" }).split(" ")).toEqual(expect.arrayContaining(["w-7", "h-4"]))
    expect(switchThumbVariants({ size: "sm" }).split(" ")).toEqual(expect.arrayContaining(["size-2.5", "data-[state=checked]:translate-x-3.5"]))
  })

  test("the thumb slides only with motion allowed, and only on transform", () => {
    const thumb = switchThumbVariants().split(" ")
    expect(thumb).toContain("motion-safe:transition-transform")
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
  test.each(sizes)("size=%s applies every bound token", (size) => {
    const track = new Set(switchVariants({ size }).split(/\s+/))
    const byPart: Record<string, Set<string>> = {
      root: track,
      hitArea: track,
      row: new Set(labelRowClassName.split(" ")),
      description: new Set(labelDescriptionClassName.split(" ")),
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
