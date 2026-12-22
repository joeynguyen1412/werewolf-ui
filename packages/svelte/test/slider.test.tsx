import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RS from "@/registry/werewolf/ui/slider"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// jsdom has no ResizeObserver; both sliders measure the thumb with one.
globalThis.ResizeObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

// Positions are inline styles, and dir is each primitive's own.
const IGNORE = /^(?:data-slider-impl|style|dir|tabindex|aria-disabled)$/
const slider = sv(ui("slider", "Slider"), "<Slider {...p} />", "let p = $props()")
const same = (react: React.ReactElement, props: Record<string, unknown>) => expectClientParity(react, slider, { props, ignore: IGNORE })

describe("Slider", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(`one value, ${orientation}`, async () => {
      await same(<RS.Slider aria-label="Volume" defaultValue={[40]} orientation={orientation} />, { "aria-label": "Volume", defaultValue: [40], orientation })
    })
  test("a range with thumb names and marks", async () => {
    const marks = [{ value: 0, label: "$0" }, { value: 50, label: "$50" }, { value: 100, label: "$100" }]
    await same(
      <RS.Slider aria-label="Price" defaultValue={[20, 50]} thumbLabels={["Minimum price", "Maximum price"]} marks={marks} />,
      { "aria-label": "Price", defaultValue: [20, 50], thumbLabels: ["Minimum price", "Maximum price"], marks },
    )
  })
  test("steps, disabled, with the value printed", async () => {
    await same(
      <RS.Slider label="Quality" variant="steps" defaultValue={[50]} disabled showValue formatValue={(v) => `${v}%`} />,
      { label: "Quality", variant: "steps", defaultValue: [50], disabled: true, showValue: true, formatValue: (v: number) => `${v}%` },
    )
  })
  test("inline, in a group", async () => {
    await expectClientParity(
      <RS.SliderGroup aria-label="Adjust">
        <RS.Slider variant="inline" label="Exposure" defaultValue={[30]} />
        <RS.Slider variant="inline" aria-label="Contrast" defaultValue={[70]} formatValue={(v) => `${v}%`} />
      </RS.SliderGroup>,
      sv(ui("slider", "Slider", "SliderGroup"), `<SliderGroup aria-label="Adjust"><Slider variant="inline" label="Exposure" defaultValue={[30]} /><Slider variant="inline" aria-label="Contrast" defaultValue={[70]} formatValue={(v) => \`\${v}%\`} /></SliderGroup>`),
      { ignore: IGNORE },
    )
  })
  test("arrow keys move the value, and Home and End go to the ends", async () => {
    const changes: number[][] = []
    const { host, destroy } = await mountSvelte(slider, { "aria-label": "Volume", defaultValue: [40], step: 10, onValueChange: (v: number[]) => changes.push(v) })
    const thumb = host.querySelector<HTMLElement>('[role="slider"]')!
    const press = (key: string) => {
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
      flushSync()
    }
    press("ArrowRight")
    expect(changes.at(-1)).toEqual([50])
    expect(thumb.getAttribute("aria-valuenow")).toBe("50")
    press("ArrowDown")
    expect(changes.at(-1)).toEqual([40])
    press("End")
    expect(changes.at(-1)).toEqual([100])
    press("Home")
    expect(changes.at(-1)).toEqual([0])
    destroy()
  })
  test("a key step shows the value over the thumb", async () => {
    const { host, destroy } = await mountSvelte(slider, { "aria-label": "Price", defaultValue: [40], step: 10, formatValue: (v: number) => `$${v}` })
    const thumb = host.querySelector<HTMLElement>('[role="slider"]')!
    // A focus event alone, as a pointer press gives it: no tooltip until a key moves the value.
    thumb.dispatchEvent(new FocusEvent("focus"))
    flushSync()
    expect(host.querySelector('[data-slot="slider-value"]')).toBeNull()
    thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }))
    flushSync()
    expect(host.querySelector('[data-slot="slider-value"]')!.textContent).toBe("$50")
    expect(thumb.getAttribute("aria-valuetext")).toBe("$50")
    thumb.dispatchEvent(new FocusEvent("blur"))
    flushSync()
    expect(host.querySelector('[data-slot="slider-value"]')).toBeNull()
    destroy()
  })
  test("two thumbs keep their order and the gap between them", async () => {
    const changes: number[][] = []
    const { host, destroy } = await mountSvelte(slider, { "aria-label": "Price", defaultValue: [40, 50], step: 10, minStepsBetweenThumbs: 1, onValueChange: (v: number[]) => changes.push(v) })
    const [first] = host.querySelectorAll<HTMLElement>('[role="slider"]')
    first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }))
    flushSync()
    expect(changes).toEqual([])
    destroy()
  })
})
