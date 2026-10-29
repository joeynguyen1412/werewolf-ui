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
import {
  Slider,
  sliderClassName,
  sliderRangeClassName,
  sliderStopClassName,
  sliderThumbClassName,
  sliderTrackClassName,
  sliderValueClassName,
} from "@/registry/werewolf/ui/slider"
import { tooltipContentClassName } from "@/registry/werewolf/ui/tooltip"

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

  const tooltip = () => container.querySelector('[data-slot="slider-value"]')
  const pointer = (target: EventTarget, type: string) =>
    act(async () => {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }))
    })

  test("no value tooltip at rest", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    expect(tooltip()).toBeNull()
  })

  test("dragging shows the value over the thumb until the pointer is let go", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    await pointer(container.querySelector('[data-slot="slider"]')!, "pointerdown")
    // The primitive moves and focuses the thumb nearest the press.
    expect(document.activeElement).toBe(thumbs()[0])
    expect(tooltip()?.textContent).toBe(thumbs()[0].getAttribute("aria-valuenow"))
    expect(tooltip()!.getAttribute("aria-hidden")).toBe("true")
    expect(tooltip()!.parentElement).toBe(thumbs()[0])
    await pointer(document, "pointerup")
    expect(tooltip()).toBeNull()
  })

  test("the keyboard shows the value, follows each step and hides on blur", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} step={5} />))
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowRight")
    expect(tooltip()?.textContent).toBe("65")
    await act(async () => thumbs()[0].blur())
    expect(tooltip()).toBeNull()
  })

  test("each thumb of a range shows its own value", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />))
    await act(async () => thumbs()[1].focus())
    await key(thumbs()[1], "ArrowLeft")
    expect(tooltip()?.textContent).toBe("79")
    expect(tooltip()!.parentElement).toBe(thumbs()[1])
  })

  test("a controlled slider shows the value it is given", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" value={[30]} />))
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowRight")
    expect(tooltip()?.textContent).toBe("30")
  })

  test("formatValue writes the tooltip and aria-valuetext", async () => {
    await act(async () => root.render(<Slider aria-label="Price" defaultValue={[40]} formatValue={(v) => `$${v}`} />))
    expect(thumbs()[0].getAttribute("aria-valuetext")).toBe("$40")
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowRight")
    expect(tooltip()?.textContent).toBe("$41")
    expect(thumbs()[0].getAttribute("aria-valuetext")).toBe("$41")
  })

  test("without formatValue there is no aria-valuetext, so the number is read once", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[40]} />))
    expect(thumbs()[0].hasAttribute("aria-valuetext")).toBe(false)
  })

  test("the tooltip still shows when the value is not printed", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} />))
    expect(container.querySelector('[data-slot="slider-readout"]')).toBeNull()
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowRight")
    expect(tooltip()?.textContent).toBe("51")
  })

  test("showValue prints the value beside the track and leaves the tooltip on", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} showValue formatValue={(v) => `$${v}`} />))
    const readout = container.querySelector('[data-slot="slider-readout"]')
    expect(readout?.textContent).toBe("$50")
    expect(readout?.getAttribute("aria-hidden")).toBe("true")
    expect(readout?.parentElement?.getAttribute("data-slot")).toBe("slider-field")
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowRight")
    expect(tooltip()?.textContent).toBe("$51")
    expect(container.querySelector('[data-slot="slider-readout"]')?.textContent).toBe("$51")
  })

  test("variant steps draws a stop at each step and the arrow key lands on the next one", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} variant="steps" />))
    expect(container.querySelectorAll('[data-slot="slider-step"]')).toHaveLength(5)
    expect(container.querySelector('[data-slot="slider-stop"]')).toBeNull()
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("75")
  })

  test("a fine step still moves, and does not draw a stop at every integer", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} variant="steps" step={1} />))
    expect(container.querySelectorAll('[data-slot="slider-step"]')).toHaveLength(0)
    expect(container.querySelectorAll('[data-slot="slider-stop"]')).toHaveLength(1)
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("51")
  })

  test("the vertical tooltip sits beside the thumb", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} orientation="vertical" />))
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowUp")
    expect(tooltip()!.className.split(" ")).toEqual(expect.arrayContaining(["left-full", "ml-xs"]))
  })

  const segments = () => ({
    track: [...container.querySelectorAll('[data-slot="slider-track"]')],
    range: container.querySelector('[data-slot="slider-range"]')!,
    stops: container.querySelectorAll('[data-slot="slider-stop"]').length,
  })

  test("one value: the range from the start, the gray rest after the handle, one stop dot at the end", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    const { track, range, stops } = segments()
    expect(track).toHaveLength(1)
    expect(range.className).toContain("start-0")
    expect(stops).toBe(1)
    expect(container.querySelector<HTMLElement>('[data-slot="slider"]')!.style.getPropertyValue("--slider-high")).toBe("0.6")
  })

  test("a range: gray before and after, the range between the handles, a stop dot at each end", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />))
    const { track, range, stops } = segments()
    expect(track).toHaveLength(2)
    expect(range.className).toContain("rounded-full")
    expect(stops).toBe(2)
    const style = container.querySelector<HTMLElement>('[data-slot="slider"]')!.style
    expect([style.getPropertyValue("--slider-low"), style.getPropertyValue("--slider-high")]).toEqual(["0.2", "0.8"])
  })

  test("the segments follow each step", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} step={5} />))
    await key(thumbs()[0], "ArrowRight")
    expect(container.querySelector<HTMLElement>('[data-slot="slider"]')!.style.getPropertyValue("--slider-high")).toBe("0.65")
  })

  test("a press marks the slider as pressing, a move as dragging, and letting go clears both", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    const bar = container.querySelector('[data-slot="slider"]')!
    await pointer(bar, "pointerdown")
    expect([bar.hasAttribute("data-pressing"), bar.hasAttribute("data-dragging")]).toEqual([true, false])
    await pointer(document, "pointermove")
    expect(bar.hasAttribute("data-dragging")).toBe(true)
    await pointer(document, "pointerup")
    expect([bar.hasAttribute("data-pressing"), bar.hasAttribute("data-dragging")]).toEqual([false, false])
  })

  test("disabled can't be moved and marks the slider for the disabled look", async () => {
    await act(async () => root.render(<Slider aria-label="Brightness" defaultValue={[30]} disabled />))
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("30")
    expect(container.querySelector('[data-slot="slider"]')!.hasAttribute("data-disabled")).toBe(true)
  })
})

describe("Slider classes", () => {
  test("the range, the handle and the stop dots take the disabled icon color through bg-current when the slider is disabled", () => {
    for (const classes of [sliderRangeClassName, sliderStopClassName]) {
      expect(classes.split(" ")).toEqual(expect.arrayContaining(["in-data-disabled:bg-current", "in-data-disabled:text-icon-disabled"]))
    }
    expect(sliderThumbClassName.split(" ")).toEqual(expect.arrayContaining(["in-data-disabled:after:bg-current", "in-data-disabled:text-icon-disabled"]))
  })

  test("a 4px handle still has a size-target-min hit area", () => {
    expect(sliderThumbClassName.split(" ")).toEqual(
      expect.arrayContaining(["data-[orientation=horizontal]:w-1", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"])
    )
  })

  test("the handle box is as tall as the slider, so the handle sits centered on the track", () => {
    expect(sliderClassName.split(" ")).toContain("data-[orientation=horizontal]:h-8")
    expect(sliderThumbClassName.split(" ")).toEqual(expect.arrayContaining(["data-[orientation=horizontal]:h-8", "after:top-1/2", "after:-translate-1/2"]))
    expect(sliderTrackClassName.split(" ")).toEqual(expect.arrayContaining(["group-data-[orientation=horizontal]/slider:top-1/2", "group-data-[orientation=horizontal]/slider:-translate-y-1/2"]))
  })

  test("the handle thins and the track opens around it while pressed", () => {
    expect(sliderThumbClassName.split(" ")).toContain("group-data-pressing/slider:data-[orientation=horizontal]:after:w-0.5")
    expect(sliderClassName.split(" ")).toContain("data-pressing:[--slider-gap:var(--spacing-sm)]")
  })

  test("a press or a key step glides, a drag follows the pointer with no transition", () => {
    const classes = sliderClassName.split(" ")
    expect(classes).toEqual(
      expect.arrayContaining([
        "[&>span:has(>[role=slider])]:motion-safe:transition-[left,right,bottom]",
        "data-dragging:[&>span:has(>[role=slider])]:transition-none",
        "data-dragging:[&>[data-slot=slider-track]]:transition-none",
        "data-dragging:[&>[data-slot=slider-range]]:transition-none",
      ])
    )
  })

  test("the value tooltip is Tooltip's surface", () => {
    expect(sliderValueClassName.split(" ")).toEqual(expect.arrayContaining(tooltipContentClassName.split(" ")))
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
      indicator: new Set(sliderStopClassName.split(" ")),
      thumb,
      mark: thumb,
      hitArea: thumb,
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
      {/* @ts-expect-error a name is required: aria-label or aria-labelledby */}
      <Slider defaultValue={[40]} />
      <Slider aria-label="Volume" defaultValue={[40]} />
    </>
  )
}
