import { describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RS from "@/registry/werewolf/ui/slider"
import * as VS from "@/registry/werewolf/vue/ui/slider"
import { expectClientParity, thumbGlide } from "./helpers/parity"

// jsdom has no ResizeObserver; both primitives measure the thumb with one.
globalThis.ResizeObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

// Positions are inline styles, and dir is each primitive's own.
const IGNORE = /^(?:data-slider-impl|style|dir|data-orientation|tabindex|aria-orientation|aria-disabled|data-disabled)$/

async function same(react: React.ReactElement, props: Record<string, unknown>, slots = {}) {
  const { react: a, vue: b } = await expectClientParity(react, VS.Slider, props, slots, { ignore: IGNORE, normalize: thumbGlide })
  return { a, b }
}

describe("Slider", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(`one value, ${orientation}`, async () => {
      await same(<RS.Slider aria-label="Volume" defaultValue={[40]} orientation={orientation} />, { ariaLabel: "Volume", defaultValue: [40], orientation })
    })
  test("a range with thumb names and marks", async () => {
    const marks = [{ value: 0, label: "$0" }, { value: 50, label: "$50" }, { value: 100, label: "$100" }]
    await same(
      <RS.Slider aria-label="Price" defaultValue={[20, 50]} thumbLabels={["Minimum price", "Maximum price"]} marks={marks} />,
      { ariaLabel: "Price", defaultValue: [20, 50], thumbLabels: ["Minimum price", "Maximum price"], marks },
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
      VS.SliderGroup,
      { "aria-label": "Adjust" },
      {
        default: () => [
          h(VS.Slider, { variant: "inline", label: "Exposure", defaultValue: [30] }),
          h(VS.Slider, { variant: "inline", ariaLabel: "Contrast", defaultValue: [70], formatValue: (v: number) => `${v}%` }),
        ],
      },
      { ignore: IGNORE, normalize: thumbGlide },
    )
  })
  test("arrow keys move the value", async () => {
    const wrapper = mount(VS.Slider, { props: { ariaLabel: "Volume", defaultValue: [40], step: 10 }, attachTo: document.body })
    await wrapper.get('[role="slider"]').trigger("keydown", { key: "ArrowRight" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([[50]])
    wrapper.unmount()
  })
  test("a key step shows the value over the thumb", async () => {
    const wrapper = mount(VS.Slider, { props: { ariaLabel: "Price", defaultValue: [40], step: 10, formatValue: (v: number) => `$${v}` }, attachTo: document.body })
    // The primitive learns its thumbs once mounted.
    await flushPromises()
    const thumb = wrapper.get('[role="slider"]')
    await thumb.trigger("focus")
    expect(wrapper.find('[data-slot="slider-value"]').exists()).toBe(false)
    await thumb.trigger("keydown", { key: "ArrowRight" })
    await flushPromises()
    expect(wrapper.get('[data-slot="slider-value"]').text()).toBe("$50")
    expect(thumb.attributes("aria-valuetext")).toBe("$50")
    await thumb.trigger("blur")
    expect(wrapper.find('[data-slot="slider-value"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
