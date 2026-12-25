import { describe, test } from "vitest"

import * as RS from "@/registry/werewolf/ui/slider"
import { sameOnPage } from "./helpers/from-react"

// jsdom has no ResizeObserver; both sliders measure the thumb with one.
globalThis.ResizeObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

// Positions are inline styles, and dir is each primitive's own.
const IGNORE = /^(?:data-slider-impl|style|dir|tabindex|aria-disabled)$/
const same = (react: React.ReactElement) => sameOnPage(react, { ignore: IGNORE })

describe("Slider", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(`one value, ${orientation}`, async () => {
      await same(<RS.Slider aria-label="Volume" defaultValue={[40]} orientation={orientation} />)
    })
  test("a range with thumb names and marks", async () => {
    const marks = [{ value: 0, label: "$0" }, { value: 50, label: "$50" }, { value: 100, label: "$100" }]
    await same(
      <RS.Slider aria-label="Price" defaultValue={[20, 50]} thumbLabels={["Minimum price", "Maximum price"]} marks={marks} />)
  })
  test("steps, disabled, with the value printed", async () => {
    await same(
      <RS.Slider label="Quality" variant="steps" defaultValue={[50]} disabled showValue formatValue={(v) => `${v}%`} />)
  })
  test("inline, in a group", async () => {
    await sameOnPage(<RS.SliderGroup aria-label="Adjust">
        <RS.Slider variant="inline" label="Exposure" defaultValue={[30]} />
        <RS.Slider variant="inline" aria-label="Contrast" defaultValue={[70]} formatValue={(v) => `${v}%`} />
      </RS.SliderGroup>, { ignore: IGNORE })
  })
})
