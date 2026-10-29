// @vitest-environment jsdom
// Markup and token bindings, then the keyboard and the pointer in jsdom. Checklist: WAI-ARIA APG slider and multi-thumb slider patterns.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/slider.spec.json"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Slider,
  sliderClassName,
  sliderGripClassName,
  sliderLabelClassName,
  sliderLabelLayerOnRangeClassName,
  sliderLabelOnRangeClassName,
  sliderRangeClassName,
  sliderTrackClassName,
  sliderValueClassName,
  sliderValueOnRangeClassName,
} from "@/registry/werewolf/ui/slider"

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
    } as unknown as typeof ResizeObserver
    // jsdom has no pointer capture; the primitive captures the pointer on press.
    for (const name of ["setPointerCapture", "releasePointerCapture"] as const) HTMLElement.prototype[name] ??= () => {}
    HTMLElement.prototype.hasPointerCapture ??= () => false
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

  const pointer = (target: EventTarget, type: string) =>
    act(async () => {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }))
    })
  const bar = () => container.querySelector('[data-slot="slider"]')!
  const values = () => [...container.querySelectorAll('[data-slot="slider-label-layer"]:not([data-on-range]) [data-slot="slider-value"]')].map((n) => n.textContent)

  test("the value sits in the bar, aria-hidden, and follows each step", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} step={5} />))
    expect(values()).toEqual(["60"])
    expect(container.querySelector('[data-slot="slider-value"]')!.getAttribute("aria-hidden")).toBe("true")
    await key(thumbs()[0], "ArrowRight")
    expect(values()).toEqual(["65"])
  })

  test("a range shows both values", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />))
    expect(values()).toEqual(["20 – 80"])
  })

  test("a controlled slider shows the value it is given", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" value={[30]} />))
    await key(thumbs()[0], "ArrowRight")
    expect(values()).toEqual(["30"])
  })

  test("formatValue writes the value in the bar and aria-valuetext", async () => {
    await act(async () => root.render(<Slider aria-label="Price" defaultValue={[40]} formatValue={(v) => `$${v}`} />))
    expect(thumbs()[0].getAttribute("aria-valuetext")).toBe("$40")
    await key(thumbs()[0], "ArrowRight")
    expect(values()).toEqual(["$41"])
    expect(thumbs()[0].getAttribute("aria-valuetext")).toBe("$41")
  })

  test("without formatValue there is no aria-valuetext, so the number is read once", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[40]} />))
    expect(thumbs()[0].hasAttribute("aria-valuetext")).toBe(false)
  })

  test("showValue={false} shows no value", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} showValue={false} />))
    expect(container.querySelector('[data-slot="slider-value"]')).toBeNull()
  })

  test("a label in the bar names the thumbs when nothing else does", async () => {
    await act(async () => root.render(<Slider label="Volume" defaultValue={[60]} />))
    const id = thumbs()[0].getAttribute("aria-labelledby")!
    expect(document.getElementById(id)?.textContent).toBe("Volume")
    expect(thumbs()[0].hasAttribute("aria-label")).toBe(false)
  })

  test("aria-label wins over the label in the bar", async () => {
    await act(async () => root.render(<Slider label="Vol" aria-label="Volume" defaultValue={[60]} />))
    expect(thumbs()[0].getAttribute("aria-label")).toBe("Volume")
    expect(thumbs()[0].hasAttribute("aria-labelledby")).toBe(false)
  })

  test("the copy over the range is aria-hidden and cut to the range's box", async () => {
    await act(async () => root.render(<Slider label="Price" defaultValue={[20, 80]} />))
    const copy = container.querySelector<HTMLElement>('[data-slot="slider-label-layer"][data-on-range]')!
    expect(copy.getAttribute("aria-hidden")).toBe("true")
    expect(copy.querySelector('[data-slot="slider-label"]')!.hasAttribute("id")).toBe(false)
    expect(copy.style.clipPath).toContain("0.2)")
    expect(copy.style.clipPath).toContain("0.8)")
  })

  test("a vertical slider shows no text", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" label="Volume" defaultValue={[60]} orientation="vertical" />))
    expect(container.querySelector('[data-slot="slider-label-layer"]')).toBeNull()
    expect(thumbs()[0].getAttribute("aria-label")).toBe("Volume")
  })

  test("a press marks the bar as pressed, a move as dragging, and letting go clears both", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    await pointer(bar(), "pointerdown")
    // The primitive moves and focuses the thumb nearest the press.
    expect(document.activeElement).toBe(thumbs()[0])
    expect(bar().hasAttribute("data-pressing")).toBe(true)
    expect(bar().hasAttribute("data-dragging")).toBe(false)
    await pointer(document, "pointermove")
    expect(bar().hasAttribute("data-dragging")).toBe(true)
    await pointer(document, "pointerup")
    expect([bar().hasAttribute("data-pressing"), bar().hasAttribute("data-dragging")]).toEqual([false, false])
  })

  test("disabled can't be moved and marks the slider for the disabled look", async () => {
    await act(async () => root.render(<Slider aria-label="Brightness" defaultValue={[30]} disabled />))
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("30")
    expect(container.querySelector('[data-slot="slider"]')!.hasAttribute("data-disabled")).toBe(true)
  })
})

describe("Slider classes", () => {
  test("the range is a raised accent bar inside the gray bar", () => {
    expect(sliderClassName.split(" ")).toEqual(expect.arrayContaining(["bg-background-gray", "rounded-element", "h-element-lg"]))
    expect(sliderRangeClassName.split(" ")).toEqual(expect.arrayContaining(["bg-accent", "rounded-inner", "shadow-low", "data-[orientation=horizontal]:-mx-sm"]))
    expect(sliderTrackClassName.split(" ")).toEqual(expect.arrayContaining(["data-[orientation=horizontal]:inset-x-md", "data-[orientation=horizontal]:inset-y-xs"]))
  })

  test("text over the range uses text-on-accent only", () => {
    for (const classes of [sliderLabelOnRangeClassName, sliderValueOnRangeClassName]) expect(classes.split(" ")).toContain("text-text-on-accent")
  })

  test("the thumbs glide on a press or a key step, never while dragging, and not under reduced motion", () => {
    const classes = sliderClassName.split(" ")
    expect(classes).toContain("[&>span:has(>[role=slider])]:motion-safe:transition-[left,bottom]")
    expect(classes).toContain("data-dragging:[&>span:has(>[role=slider])]:transition-none")
    expect(sliderRangeClassName.split(" ")).toContain("in-data-dragging:transition-[box-shadow]")
    expect(sliderLabelLayerOnRangeClassName.split(" ")).toContain("in-data-dragging:transition-none")
  })

  test("the grip grows on hover and press", () => {
    expect(sliderGripClassName.split(" ")).toEqual(
      expect.arrayContaining(["group-hover/slider:in-data-[orientation=horizontal]:h-4", "in-data-pressing:in-data-[orientation=horizontal]:h-5"])
    )
  })
})

describe("Slider matches components/slider.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const byPart: Record<string, Set<string>> = {
      group: new Set(sliderClassName.split(" ")),
      range: new Set(sliderRangeClassName.split(" ")),
      grip: new Set(sliderGripClassName.split(" ")),
      label: new Set(sliderLabelClassName.split(" ")),
      value: new Set(sliderValueClassName.split(" ")),
    }
    const missing = bindingsFor(sliderSpec, {})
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
      {/* @ts-expect-error a name is required: aria-label, aria-labelledby or label */}
      <Slider defaultValue={[40]} />
      <Slider aria-label="Volume" defaultValue={[40]} />
      <Slider label="Volume" defaultValue={[40]} />
    </>
  )
}
