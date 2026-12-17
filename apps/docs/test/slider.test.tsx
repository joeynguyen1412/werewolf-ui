// @vitest-environment jsdom
// Markup and token bindings, then the keyboard in jsdom. Checklist: WAI-ARIA APG slider and multi-thumb slider patterns.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/slider.spec.json"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Slider,
  SliderGroup,
  sliderClassName,
  sliderGroupClassName,
  sliderInlineClassName,
  sliderInlineFillClassName,
  sliderInlineLabelClassName,
  sliderInlineThumbClassName,
  sliderInlineValueClassName,
  sliderGripClassName,
  sliderMarkLabelClassName,
  sliderRangeClassName,
  sliderThumbClassName,
  sliderTickClassName,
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

  test("variant steps draws a tick at each step and the arrow key lands on the next one", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} variant="steps" />))
    expect(container.querySelectorAll('[data-slot="slider-step"]')).toHaveLength(5)
    expect(container.querySelector('[data-slot="slider-stop"]')).toBeNull()
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("75")
  })

  test("the tick at the current value is accent, the others secondary", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} variant="steps" />))
    const ticks = [...container.querySelectorAll('[data-slot="slider-step"]')]
    expect(ticks.map((tick) => tick.classList.contains("bg-accent"))).toEqual([false, false, true, false, false])
    expect(ticks.every((tick) => tick.classList.contains("text-icon-secondary") && tick.getAttribute("aria-hidden") === "true")).toBe(true)
    await key(thumbs()[0], "ArrowRight")
    expect([...container.querySelectorAll('[data-slot="slider-step"]')].map((tick) => tick.classList.contains("bg-accent"))).toEqual([false, false, false, true, false])
  })

  test("a fine step still moves, and does not draw a tick at every integer", async () => {
    await act(async () => root.render(<Slider aria-label="Zoom" defaultValue={[50]} variant="steps" step={1} />))
    expect(container.querySelectorAll('[data-slot="slider-step"]')).toHaveLength(0)
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("51")
  })

  const marks = [
    { value: 0, label: "Lo" },
    { value: 50, label: "Mid" },
    { value: 100, label: "Hi" },
  ]

  test("marks draw a tick and an aria-hidden label under the track, the current one emphasised", async () => {
    await act(async () => root.render(<Slider aria-label="Level" defaultValue={[50]} marks={marks} />))
    const labels = [...container.querySelectorAll('[data-slot="slider-mark"]')]
    expect(labels.map((label) => label.textContent)).toEqual(["Lo", "Mid", "Hi"])
    expect(labels.every((label) => label.getAttribute("aria-hidden") === "true")).toBe(true)
    expect(labels.map((label) => label.classList.contains("text-text-primary") && label.classList.contains("font-medium"))).toEqual([false, true, false])
    expect(labels.map((label) => label.classList.contains("text-text-secondary"))).toEqual([true, false, true])
    expect(container.querySelectorAll('[data-slot="slider-step"]')).toHaveLength(3)
    expect(container.querySelectorAll('[data-slot="slider-step"].bg-accent')).toHaveLength(1)
    await key(thumbs()[0], "ArrowRight")
    expect([...container.querySelectorAll('[data-slot="slider-mark"]')].some((label) => label.classList.contains("font-medium"))).toBe(false)
  })

  test("marks and steps share their ticks, and marks leave room for the labels", async () => {
    await act(async () => root.render(<Slider aria-label="Level" defaultValue={[50]} variant="steps" marks={marks} />))
    expect(container.querySelectorAll('[data-slot="slider-step"]')).toHaveLength(5)
    expect(container.querySelector('[data-slot="slider"]')!.className.split(" ")).toEqual(expect.arrayContaining(["data-[orientation=horizontal]:mb-2xl"]))
    await act(async () => root.render(<Slider aria-label="Level" defaultValue={[50]} />))
    expect(container.querySelector('[data-slot="slider"]')!.className.split(" ")).not.toContain("data-[orientation=horizontal]:mb-2xl")
  })

  test("a vertical slider puts ticks and labels to the right", async () => {
    await act(async () => root.render(<Slider aria-label="Level" defaultValue={[50]} orientation="vertical" marks={marks} />))
    const label = container.querySelector('[data-slot="slider-mark"]') as HTMLElement
    expect(label.className.split(" ")).toContain("group-data-[orientation=vertical]/slider:left-[calc(100%_+_var(--spacing-xs)_*_2_+_var(--spacing)_*_1.5)]")
    expect(label.style.getPropertyValue("--slider-at")).toBe("0")
    expect(label.className.split(" ")).toContain("group-data-[orientation=vertical]/slider:bottom-[var(--slider-pos)]")
  })

  test("the thumb is a knob with one aria-hidden 2px grip line, and no slider gap is computed", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    const grips = thumbs()[0].querySelectorAll('[data-slot="slider-grip"]')
    expect(grips).toHaveLength(1)
    expect(grips[0].getAttribute("aria-hidden")).toBe("true")
    expect(grips[0].children).toHaveLength(0)
    expect(container.innerHTML).not.toContain("--slider-gap")
  })

  test("the vertical tooltip sits beside the thumb", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} orientation="vertical" />))
    await act(async () => thumbs()[0].focus())
    await key(thumbs()[0], "ArrowUp")
    expect(tooltip()!.className.split(" ")).toEqual(expect.arrayContaining(["left-full", "ml-xs"]))
  })

  const parts = () => ({
    track: [...container.querySelectorAll('[data-slot="slider-track"]')],
    range: container.querySelector('[data-slot="slider-range"]')!,
  })

  test("one value: one rail, the range from the start", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} />))
    const { track, range } = parts()
    expect(track).toHaveLength(1)
    expect(range.className).toContain("start-(--slider-inset)")
    expect(container.querySelector('[data-slot="slider-stop"]')).toBeNull()
    expect(container.querySelector<HTMLElement>('[data-slot="slider"]')!.style.getPropertyValue("--slider-high")).toBe("0.6")
  })

  test("a range: the range runs between the knobs over one rail", async () => {
    await act(async () => root.render(<Slider aria-label="Price" thumbLabels={["Minimum price", "Maximum price"]} defaultValue={[20, 80]} />))
    const { track, range } = parts()
    expect(track).toHaveLength(1)
    expect(range.className).toContain("rounded-full")
    expect(range.className).toContain("start-[var(--slider-start)]")
    const style = container.querySelector<HTMLElement>('[data-slot="slider"]')!.style
    expect([style.getPropertyValue("--slider-low"), style.getPropertyValue("--slider-high")]).toEqual(["0.2", "0.8"])
  })

  test("the segments follow each step", async () => {
    await act(async () => root.render(<Slider aria-label="Volume" defaultValue={[60]} step={5} />))
    await key(thumbs()[0], "ArrowRight")
    expect(container.querySelector<HTMLElement>('[data-slot="slider"]')!.style.getPropertyValue("--slider-high")).toBe("0.65")
  })

  test("inline prints its label and value inside the track and names the thumb with label", async () => {
    await act(async () =>
      root.render(<Slider variant="inline" label="Rider speed" defaultValue={[40]} max={60} formatValue={(v) => `${v} km/h`} />)
    )
    const row = container.querySelector('[data-slot="slider-inline"]')!
    expect(row.querySelector('[data-slot="slider-label"]')!.textContent).toBe("Rider speed")
    expect(row.querySelector('[data-slot="slider-label"]')!.getAttribute("aria-hidden")).toBe("true")
    const readout = row.querySelector('[data-slot="slider-readout"]')!
    expect(readout.getAttribute("aria-hidden")).toBe("true")
    expect(readout.lastElementChild!.textContent).toBe("40 km/h")
    const [thumb] = thumbs()
    expect(thumbs()).toHaveLength(1)
    expect(thumb.getAttribute("aria-label")).toBe("Rider speed")
    expect(thumb.getAttribute("aria-valuetext")).toBe("40 km/h")
    expect(row.querySelector('[data-slot="slider-range"]')).not.toBeNull()
    expect(row.querySelector('[data-slot="slider-track"], [data-slot="slider-grip"]')).toBeNull()
  })

  test("inline reserves the widest of min and max, so the value never shifts the slider", async () => {
    await act(async () =>
      root.render(<Slider variant="inline" label="Temperature" defaultValue={[20]} min={-10} max={45} formatValue={(v) => `${v} °C`} />)
    )
    const parts = [...container.querySelectorAll('[data-slot="slider-readout"] > span')]
    expect(parts.map((p) => [p.textContent, p.classList.contains("invisible")])).toEqual([
      ["-10 °C", true],
      ["45 °C", true],
      ["20 °C", false],
    ])
  })

  test("inline follows the keyboard, shows no tooltip and stays horizontal", async () => {
    await act(async () =>
      root.render(<Slider variant="inline" label="Wind angle" defaultValue={[0]} max={360} orientation="vertical" />)
    )
    const [thumb] = thumbs()
    await act(async () => thumb.focus())
    await key(thumb, "ArrowRight")
    expect(thumb.getAttribute("aria-valuenow")).toBe("1")
    expect(container.querySelector('[data-slot="slider-readout"]')!.lastElementChild!.textContent).toBe("1")
    expect(container.querySelector('[data-slot="slider-value"]')).toBeNull()
    expect(container.querySelector('[data-slot="slider"]')!.getAttribute("data-orientation")).toBe("horizontal")
  })

  test("aria-label still wins over label on an inline slider", async () => {
    await act(async () => root.render(<Slider variant="inline" label="Speed" aria-label="Rider speed" defaultValue={[10]} />))
    expect(thumbs()[0].getAttribute("aria-label")).toBe("Rider speed")
  })

  test("a disabled inline slider marks the whole row, so the label and the value dim too", async () => {
    await act(async () => root.render(<Slider variant="inline" label="Wind speed" defaultValue={[5]} disabled />))
    await key(thumbs()[0], "ArrowRight")
    expect(thumbs()[0].getAttribute("aria-valuenow")).toBe("5")
    expect(container.querySelector('[data-slot="slider-inline"]')!.hasAttribute("data-disabled")).toBe(true)
  })

  test("SliderGroup is a named group that holds inline rows", async () => {
    await act(async () =>
      root.render(
        <SliderGroup aria-label="Conditions">
          <Slider variant="inline" label="Rider speed" defaultValue={[40]} />
          <Slider variant="inline" label="Wind speed" defaultValue={[0]} />
        </SliderGroup>
      )
    )
    const group = container.querySelector('[data-slot="slider-group"]')!
    expect(group.getAttribute("role")).toBe("group")
    expect(group.getAttribute("aria-label")).toBe("Conditions")
    expect(group.querySelectorAll('[data-slot="slider-inline"]')).toHaveLength(2)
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
  test("the range, the grip and the ticks take the disabled icon color when the slider is disabled, and the knob lies flat", () => {
    expect(sliderRangeClassName.split(" ")).toEqual(expect.arrayContaining(["in-data-disabled:bg-current", "in-data-disabled:text-icon-disabled"]))
    expect(sliderGripClassName.split(" ")).toContain("in-data-disabled:text-icon-disabled")
    expect(sliderThumbClassName.split(" ")).toEqual(
      expect.arrayContaining(["in-data-disabled:bg-background-disabled", "in-data-disabled:shadow-none"])
    )
  })

  test("the thumb is a sculpted circular knob: 20px, bg-background-knob, shadow-med, pressed scale", () => {
    expect(sliderThumbClassName.split(" ")).toEqual(
      expect.arrayContaining([
        "size-5",
        "rounded-full",
        "border",
        "border-border-control",
        "bg-background-knob",
        "shadow-med",
        "motion-safe:active:scale-pressed",
        "before:min-h-(--size-target-min)",
        "before:min-w-(--size-target-min)",
        "focus-visible:focus-ring",
      ])
    )
    expect(sliderThumbClassName).not.toMatch(/after:/)
    expect(sliderThumbClassName).toContain("group/thumb")
  })

  test("the knob is as tall as the slider, so it sits centered on the rail", () => {
    expect(sliderClassName.split(" ")).toContain("data-[orientation=horizontal]:h-5")
    expect(sliderThumbClassName.split(" ")).toContain("size-5")
    expect(sliderTrackClassName.split(" ")).toEqual(expect.arrayContaining(["group-data-[orientation=horizontal]/slider:top-1/2", "group-data-[orientation=horizontal]/slider:-translate-y-1/2"]))
  })

  test("the rail is a recessed 12px channel and the range glides inside it", () => {
    expect(sliderTrackClassName.split(" ")).toEqual(expect.arrayContaining(["rounded-full", "bg-background-track", "shadow-inset"]))
    expect(sliderRangeClassName.split(" ")).toEqual(
      expect.arrayContaining(["rounded-full", "surface-heat-track", "group-data-[orientation=horizontal]/slider:h-1.5"])
    )
    expect(sliderClassName).toContain("[--slider-inset:calc(var(--border-width)_+_var(--spacing-2xs))]")
    expect(sliderRangeClassName.split(" ")).not.toContain("shadow-inset")
    expect(sliderClassName).not.toContain("--slider-gap")
  })

  test("the grip is a centered micro-pip: tertiary at rest, glowing accent on hover, focus and while pressed", () => {
    const classes = sliderGripClassName.split(" ")
    expect(classes).toEqual(
      expect.arrayContaining([
        "size-1.5",
        "rounded-full",
        "bg-current",
        "text-text-tertiary",
        "group-hover/thumb:bg-accent-hot",
        "group-hover/thumb:glow-accent",
        "group-focus-visible/thumb:bg-accent-hot",
        "group-focus-visible/thumb:glow-accent",
        "group-data-pressing/slider:bg-accent-hot",
        "group-data-pressing/slider:glow-accent",
      ])
    )
    expect(classes).not.toContain("transition-colors")
  })

  test("a press or a key step glides, a drag follows the pointer with no transition", () => {
    const classes = sliderClassName.split(" ")
    expect(classes).toEqual(
      expect.arrayContaining([
        "[&>span:has(>[role=slider])]:motion-safe:transition-[left,right,bottom]",
        "data-dragging:[&>span:has(>[role=slider])]:transition-none",
      ])
    )
    expect(sliderRangeClassName.split(" ")).toContain("group-data-dragging/slider:transition-none")
  })

  test("inline: the track is segmented Tabs' list, and in a group every row takes the group's columns", () => {
    expect(sliderInlineClassName.split(" ")).toEqual(
      expect.arrayContaining([
        "h-element-xl",
        "rounded-element",
        "border-border",
        "bg-background-sunken",
        "p-2xs",
        "shadow-inset",
        "has-[[data-slot=slider-thumb]:focus-visible]:focus-ring",
        "in-data-[slot=slider-group]:grid-cols-subgrid",
      ])
    )
    expect(sliderGroupClassName.split(" ")).toContain("grid-cols-[max-content_minmax(0,1fr)_max-content]")
  })

  test("inline: the fill is the raised seat, with a color-only press and no transition while dragging", () => {
    const classes = sliderInlineFillClassName.split(" ")
    expect(classes).toEqual(
      expect.arrayContaining([
        "surface-seat",
        "group-hover/inline:overlay-hover",
        "group-data-pressing/slider:overlay-pressed",
        "group-data-dragging/slider:transition-none",
        "in-data-disabled:bg-background-disabled",
        "in-data-disabled:shadow-none",
      ])
    )
    expect(classes).not.toContain("surface-heat-track")
    expect(sliderInlineFillClassName).not.toMatch(/scale/)
    expect(sliderInlineThumbClassName).not.toMatch(/scale/)
  })

  test("inline: the handle is a 2px line that glows like the grip, with a hit area of at least size-target-min", () => {
    expect(sliderInlineThumbClassName.split(" ")).toEqual(
      expect.arrayContaining([
        "w-0.5",
        "h-4",
        "bg-current",
        "text-text-tertiary",
        "group-hover/inline:bg-accent-hot",
        "group-hover/inline:glow-accent",
        "focus-visible:bg-accent-hot",
        "group-data-pressing/slider:bg-accent-hot",
        "before:min-h-(--size-target-min)",
        "before:min-w-(--size-target-min)",
        "in-data-disabled:text-icon-disabled",
      ])
    )
  })

  test("inline: the label is secondary text and the value is medium primary text with tabular figures", () => {
    expect(sliderInlineLabelClassName.split(" ")).toEqual(expect.arrayContaining(["text-sm", "text-text-secondary", "px-md"]))
    expect(sliderInlineValueClassName.split(" ")).toEqual(
      expect.arrayContaining(["text-sm", "font-medium", "text-text-primary", "tabular-nums"])
    )
  })

  test("the value tooltip is Tooltip's surface", () => {
    expect(sliderValueClassName.split(" ")).toEqual(expect.arrayContaining(tooltipContentClassName.split(" ")))
  })

  test("the track is the recessed channel fill, like Progress", () => {
    expect(sliderTrackClassName.split(" ")).toContain("bg-background-track")
  })
})

describe("Slider matches components/slider.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const thumb = new Set(sliderThumbClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      track: new Set(sliderTrackClassName.split(" ")),
      range: new Set(sliderRangeClassName.split(" ")),
      indicator: new Set(sliderTickClassName.split(" ")),
      label: new Set(sliderMarkLabelClassName.split(" ")),
      grip: new Set(sliderGripClassName.split(" ")),
      thumb,
      hitArea: thumb,
      value: new Set(sliderValueClassName.split(" ")),
    }
    const missing = bindingsFor(sliderSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every token bound to variant inline is a class on its inline part", () => {
    const byPart: Record<string, Set<string>> = {
      track: new Set(sliderInlineClassName.split(" ")),
      range: new Set(sliderInlineFillClassName.split(" ")),
      thumb: new Set(sliderInlineThumbClassName.split(" ")),
      label: new Set(sliderInlineLabelClassName.split(" ")),
      value: new Set(sliderInlineValueClassName.split(" ")),
    }
    const inline = bindingsFor(sliderSpec, { variant: "inline" }).filter((b) => b.scope.includes("variant=inline"))
    expect(inline.length).toBeGreaterThan(0)
    const missing = inline
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example names each thumb", () => {
    for (const example of sliderSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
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
