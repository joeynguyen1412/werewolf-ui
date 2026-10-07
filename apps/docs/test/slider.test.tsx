// @vitest-environment jsdom
// Markup and token bindings, then the keyboard in jsdom. Checklist: WAI-ARIA APG slider and multi-thumb slider patterns.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/slider.spec.json"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Slider, sliderRangeClassName, sliderThumbClassName, sliderTrackClassName } from "@/registry/werewolf/ui/slider"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const sliderSpec = spec as ComponentSpec

describe("Slider in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    // jsdom has no layout; the primitive measures the thumb with this.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const thumbs = () => [...container.querySelectorAll('[role="slider"]')] as HTMLElement[]
  const key = (target: Element, k: string) =>
    act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }))
    })

  test("one thumb per value, each a named slider with its value and range", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    expect(thumbs()).toHaveLength(1)
    const [thumb] = thumbs()
    expect([thumb.getAttribute("aria-label"), thumb.getAttribute("aria-valuenow"), thumb.getAttribute("aria-valuemin"), thumb.getAttribute("aria-valuemax")]).toEqual([
      "Volume",
      "60",
      "0",
      "100",
    ])
  })

  test("a range has two thumbs, each with its own name", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />))
    expect(thumbs().map((t) => t.getAttribute("aria-label"))).toEqual(["Minimum price", "Maximum price"])
  })

  test("selection shows the bounds and live values under two handles", async () => {
    await act(async () =>
      root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} variant="selection" size="lg" defaultValue={[35, 76]} />)
    )
    expect(thumbs()).toHaveLength(2)
    expect(container.querySelector('[data-slot="slider-track"]')?.className).toContain("h-element-lg")
    expect([...container.querySelectorAll('[data-slot="slider-bound"]')].map((n) => n.textContent)).toEqual(["0", "100"])
    expect([...container.querySelectorAll('[data-slot="slider-value"]')].map((n) => n.textContent)).toEqual(["35", "76"])
    expect(container.querySelector('[data-slot="slider-values"]')?.getAttribute("aria-hidden")).toBe("true")
    await key(thumbs()[0], "ArrowRight")
    expect([...container.querySelectorAll('[data-slot="slider-value"]')].map((n) => n.textContent)).toEqual(["36", "76"])
  })

  test("the default style remains a compact single-thumb slider", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    expect(container.querySelector('[data-slot="slider-values"]')).toBeNull()
    expect(container.querySelector('[data-slot="slider-track"]')?.className).toContain("h-1")
    expect(thumbs()[0].className).toContain("size-4")
  })

  test("controlled selection values follow the value prop", async () => {
    const props = { "aria-label": "Price", thumbLabels: ["Minimum price", "Maximum price"], variant: "selection" as const }
    await act(async () => root.render(<Slider {...props} value={[25, 75]} />))
    expect([...container.querySelectorAll('[data-slot="slider-value"]')].map((n) => n.textContent)).toEqual(["25", "75"])
    await act(async () => root.render(<Slider {...props} value={[30, 70]} />))
    expect([...container.querySelectorAll('[data-slot="slider-value"]')].map((n) => n.textContent)).toEqual(["30", "70"])
  })

  test("selection values at the ends take the place of the bound labels", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} variant="selection" defaultValue={[0, 100]} />))
    expect([...container.querySelectorAll('[data-slot="slider-bound"]')].every((n) => n.hasAttribute("hidden"))).toBe(true)
    expect([...container.querySelectorAll('[data-slot="slider-value"]')].map((n) => n.className)).toEqual([
      expect.stringContaining("translate-x-0"),
      expect.stringContaining("-translate-x-full"),
    ])
    const range = container.querySelector('[data-slot="slider-range"]') as HTMLElement
    expect(range.style.marginInlineStart).toContain("var(--spacing-xs) - 0%")
    expect(range.style.marginInlineEnd).toContain("var(--spacing-xs) - 0%")
    await key(thumbs()[0], "ArrowRight")
    expect(range.style.marginInlineStart).toContain("var(--spacing-xs) - 1%")
    await key(thumbs()[0], "Home")
    expect(range.style.marginInlineStart).toContain("var(--spacing-xs) - 0%")
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} variant="selection" value={[0, 99]} />))
    expect(range.style.marginInlineEnd).toContain("var(--spacing-xs) - 1%")
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} variant="selection" value={[0, 100]} />))
    expect(range.style.marginInlineEnd).toContain("var(--spacing-xs) - 0%")
  })

  test("nearby selection values use separate rows", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} variant="selection" defaultValue={[35, 36]} />))
    expect(container.querySelector('[data-slot="slider-values"]')?.className).toContain("h-12")
    expect(container.querySelectorAll('[data-slot="slider-value"]')[1].className).toContain("top-6")
  })

  test("aria-labelledby names every thumb", async () => {
    await act(async () => root.render(<Slider aria-labelledby="volume-label" defaultValue={[10]} />))
    expect(thumbs()[0].getAttribute("aria-labelledby")).toBe("volume-label")
  })

  test("the arrow keys move one step and End jumps to max; commit fires once per key", async () => {
    const changes: number[][] = []
    const commits: number[][] = []
    await act(async () =>
      root.render(<Slider aria-label="Volume" defaultValue={[60]} step={5} onValueChange={(v) => changes.push(v)} onValueCommit={(v) => commits.push(v)} />)
    )
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("65")
    await key(thumbs()[0], "End")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("100")
    expect(changes).toEqual([[65], [100]])
    expect(commits).toEqual([[65], [100]])
  })

  test("disabled can't be moved and marks the slider for the disabled look", async () => {
    await act(async () => root.render(<Slider aria-label="Brightness" defaultValue={[30]} disabled />))
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("30")
    expect(container.querySelector('[data-slot="slider"]')!.hasAttribute("data-disabled")).toBe(true)
  })
})

describe("Slider classes", () => {
  test.each([
    { size: "sm", track: "data-[orientation=horizontal]:h-0.5", thumb: "size-3" },
    { size: "lg", track: "data-[orientation=horizontal]:h-1.5", thumb: "size-5" },
  ] as const)("standard size=$size scales its track and thumb", ({ size, track, thumb }) => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(<Slider aria-label="Volume" size={size} defaultValue={[60]} />)
    const trackClasses = container.querySelector('[data-slot="slider-track"]')?.className.split(" ") ?? []
    const thumbClasses = container.querySelector('[data-slot="slider-thumb"]')?.className.split(" ") ?? []
    expect(trackClasses).toContain(track)
    expect(trackClasses).not.toContain("data-[orientation=horizontal]:h-1")
    expect(thumbClasses).toContain(thumb)
    expect(thumbClasses).not.toContain("size-4")
  })

  test("the range and thumb take the disabled icon color through bg-current when the slider is disabled", () => {
    for (const classes of [sliderRangeClassName, sliderThumbClassName]) {
      expect(classes.split(" ")).toEqual(expect.arrayContaining(["in-data-disabled:bg-current", "in-data-disabled:text-icon-disabled"]))
    }
  })

  test("a 16px thumb still has a size-target-min hit area", () => {
    expect(sliderThumbClassName.split(" ")).toEqual(expect.arrayContaining(["size-4", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]))
  })

  test("the track is the soft gray fill, like Progress", () => {
    expect(sliderTrackClassName.split(" ")).toContain("bg-background-gray")
  })
})

describe("Slider matches components/slider.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const thumb = new Set(sliderThumbClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      track: new Set(sliderTrackClassName.split(" ")),
      range: new Set(sliderRangeClassName.split(" ")),
      thumb,
      hitArea: thumb,
    }
    const missing = bindingsFor(sliderSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test.each(["sm", "md", "lg"] as const)("selection size=%s applies every bound token", (size) => {
    const container = document.createElement("div")
    container.innerHTML = renderToStaticMarkup(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} variant="selection" size={size} defaultValue={[35, 76]} />)
    const classes = (slot: string) => new Set((container.querySelector(`[data-slot="${slot}"]`)?.className ?? "").split(" "))
    const byPart: Record<string, Set<string>> = {
      root: classes("slider"),
      track: classes("slider-track"),
      range: classes("slider-range"),
      thumb: classes("slider-thumb"),
      hitArea: classes("slider-thumb"),
      label: classes("slider-bound"),
      value: classes("slider-value"),
    }
    const missing = bindingsFor(sliderSpec, { variant: "selection", size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example names each thumb", () => {
    for (const example of sliderSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      for (const [tag] of out.matchAll(/<span[^>]*role="slider"[^>]*>/g)) {
        expect(/ aria-label(ledby)?="[^"]+"/.test(tag), `${example.title}: ${tag}`).toBe(true)
      }
    }
  })

  test("examples write values as arrays, and the docs print them back the same way", () => {
    const tree = parseJsx('<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />')
    expect(printJsx(tree)).toBe('<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />')
  })
})

// Type check only (tsc): every thumb needs a name.
export function SliderNeedsAName() {
  return (
    <>
      {/* @ts-expect-error a name is required: aria-label or aria-labelledby */}
      <Slider defaultValue={[40]} />
      <Slider aria-label="Volume" defaultValue={[40]} />
    </>
  )
}
