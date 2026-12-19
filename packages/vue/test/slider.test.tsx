import { describe, expect, test } from "vitest"
import { h } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RS from "@/registry/werewolf/ui/slider"
import * as VS from "@/registry/werewolf/vue/ui/slider"
import { expectClientParity } from "./helpers/parity"

// jsdom has no ResizeObserver; both primitives measure the thumb with one.
globalThis.ResizeObserver ||= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

// The Vue primitive places the thumb itself, with no wrapper, so the glide that React puts on the wrapper goes on the
// thumb (the same transition, written for that structure). Positions are inline styles, and dir is each primitive's own.
const glide = (html: string) =>
  html
    .replaceAll("[&amp;>span:has(>[role=slider])]:motion-safe:transition-[left,right,bottom]", "[&amp;>[role=slider]]:motion-safe:transition-[left,right,bottom,color,background-color,border-color,box-shadow,scale,--werewolf-overlay]")
    .replaceAll("[&amp;>span:has(>[role=slider])]:motion-safe:transition-[left]", "[&amp;>[role=slider]]:motion-safe:transition-[left,color,box-shadow]")
    .replaceAll("[&amp;>span:has(>[role=slider])]", "[&amp;>[role=slider]]")
const IGNORE = /^(?:data-slider-impl|style|dir|data-orientation|tabindex|aria-orientation|aria-disabled|data-disabled)$/

async function same(react: React.ReactElement, props: Record<string, unknown>, slots = {}) {
  const { react: a, vue: b } = await expectClientParity(react, VS.Slider, props, slots, { ignore: IGNORE, normalize: glide })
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
      { ignore: IGNORE, normalize: glide },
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
