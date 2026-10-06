// @vitest-environment jsdom
// Markup and token bindings, then keyboard in jsdom. Checklist: WAI-ARIA APG radio group pattern.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/radio-group.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { labelDescriptionClassName, labelRowClassName } from "@/registry/werewolf/ui/label"
import {
  RadioGroup,
  RadioGroupItem,
  radioGroupIndicatorClassName,
  radioGroupItemClassName,
  radioGroupVariants,
} from "@/registry/werewolf/ui/radio-group"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const radioSpec = spec as ComponentSpec
type Orientation = "vertical" | "horizontal"
const orientations = radioSpec.props.orientation.values as Orientation[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const itemClasses = new Set(radioGroupItemClassName.split(" "))

function Plans(props: Partial<React.ComponentProps<typeof RadioGroup>> & { onValueChange?: (v: string) => void }) {
  return (
    <RadioGroup aria-label="Plan" defaultValue="pro" {...props}>
      <RadioGroupItem value="free" label="Free" description="Up to 3 projects." />
      <RadioGroupItem value="pro" label="Pro" description="Unlimited projects." />
      <RadioGroupItem value="team" label="Team" disabled />
      <RadioGroupItem value="enterprise" label="Enterprise" />
    </RadioGroup>
  )
}

describe("RadioGroup markup", () => {
  test("a named radiogroup of radios, the picked one checked with its dot", () => {
    const out = html(<Plans />)
    expect(out).toMatch(/^<div role="radiogroup" aria-required="false"[^>]* aria-label="Plan"/)
    expect(out.match(/role="radio"/g)).toHaveLength(4)
    expect(out).toMatch(/role="radio" aria-checked="true"[^>]*value="pro"/)
    expect(out.match(/data-slot="radio-group-indicator"/g)).toHaveLength(1)
  })

  test("each option shares the LabelRow: the label points at its circle, the description is linked", () => {
    const out = html(<Plans />)
    const free = out.match(/role="radio"[^>]*value="free"[^>]*>/)![0]
    const id = free.match(/ id="([^"]+)"/)![1]
    const described = free.match(/ aria-describedby="([^"]+)"/)![1]
    expect(out).toMatch(new RegExp(`<label[^>]* for="${id}">Free</label>`))
    expect(out).toContain(`id="${described}" class="${labelDescriptionClassName}">Up to 3 projects.</p>`)
    expect(out.match(new RegExp(`data-slot="label-row" class="${labelRowClassName}"`, "g"))).toHaveLength(4)
  })

  test("a disabled group dims every label; a disabled option dims its own", () => {
    expect(html(<Plans disabled />).match(/<label[^>]* data-disabled=""/g)).toHaveLength(4)
    expect(html(<Plans />).match(/<label[^>]* data-disabled=""/g)).toHaveLength(1)
  })

  test("the dot is the indicator's ::after in currentColor, so it takes the circle's icon color", () => {
    expect(radioGroupIndicatorClassName.split(" ")).toEqual(expect.arrayContaining(["after:bg-current", "after:size-1.5", "after:rounded-full"]))
    for (const c of ["text-icon-on-accent", "disabled:text-icon-disabled"]) expect(itemClasses, c).toContain(c)
  })

  test("a 16px circle with a size-target-min hit area", () => {
    for (const c of ["size-4", "rounded-full", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]) expect(itemClasses, c).toContain(c)
  })
})

describe("RadioGroup in the browser", () => {
  let container: HTMLDivElement
  let root: Root
  let picked: string[]

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    picked = []
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const radio = (value: string) => container.querySelector(`[role="radio"][value="${value}"]`) as HTMLButtonElement
  // The primitive moves focus on the next tick.
  const key = (el: HTMLElement, k: string) =>
    act(async () => {
      el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

  test("one tab stop for the whole group", () => {
    act(() => root.render(<Plans />))
    const stops = [...container.querySelectorAll('[role="radiogroup"], [role="radio"]')].filter((el) => el.getAttribute("tabindex") !== "-1")
    expect(stops).toHaveLength(1)
  })

  test("a press on a label picks its option", () => {
    act(() => root.render(<Plans onValueChange={(v) => picked.push(v)} />))
    act(() => (container.querySelector(`label[for="${radio("free").id}"]`) as HTMLLabelElement).click())
    expect(radio("free").getAttribute("aria-checked")).toBe("true")
    expect(picked).toEqual(["free"])
  })

  test("arrow keys move to the next option past a disabled one, and pick it", async () => {
    act(() => root.render(<Plans onValueChange={(v) => picked.push(v)} />))
    act(() => radio("pro").focus())
    await key(radio("pro"), "ArrowDown")
    expect(document.activeElement).toBe(radio("enterprise"))
    expect(radio("enterprise").getAttribute("aria-checked")).toBe("true")
    expect(picked).toEqual(["enterprise"])
  })

  test("inside a form, the picked value is submitted under name", () => {
    act(() =>
      root.render(
        <form>
          <Plans name="plan" />
        </form>
      )
    )
    expect(new FormData(container.querySelector("form")!).get("plan")).toBe("pro")
  })
})

describe("RadioGroup matches components/radio-group.spec.json", () => {
  test.each(orientations)("orientation=%s applies every bound token", (orientation) => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(radioGroupVariants({ orientation }).split(/\s+/)),
      item: itemClasses,
      hitArea: itemClasses,
      row: new Set(labelRowClassName.split(" ")),
      description: new Set(labelDescriptionClassName.split(" ")),
    }
    const missing = bindingsFor(radioSpec, { orientation })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example names the group and every option", () => {
    for (const example of radioSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const group = out.match(/<div role="radiogroup"[^>]*>/)![0]
      const labelledBy = group.match(/ aria-labelledby="([^"]+)"/)?.[1]
      expect(/ aria-label="[^"]+"/.test(group) || (!!labelledBy && out.includes(`id="${labelledBy}"`)), example.title).toBe(true)
      for (const [, id] of out.matchAll(/role="radio"[^>]* id="([^"]+)"/g)) expect(out, example.title).toContain(`for="${id}"`)
    }
  })
})

// Type check only (tsc): a group must be named.
export function GroupNeedsAName() {
  return (
    <>
      {/* @ts-expect-error a group needs aria-label or aria-labelledby */}
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" label="A" />
      </RadioGroup>
      <RadioGroup aria-label="Letter" defaultValue="a">
        <RadioGroupItem value="a" label="A" />
      </RadioGroup>
    </>
  )
}
