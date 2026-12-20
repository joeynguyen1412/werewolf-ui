import { afterEach, describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RC from "@/registry/werewolf/ui/color-picker"
import * as VC from "@/registry/werewolf/vue/ui/color-picker"
import { expectClientParity, expectParity } from "./helpers/parity"

const IGNORE = /^(?:style|tabindex|data-dismissable-layer|data-aria-hidden|aria-hidden|aria-controls|aria-haspopup|aria-expanded|data-state|data-side|data-align|dir)$/
const SWATCHES = ["#e11d48", "#2563eb", "#16a34a"]

afterEach(() => {
  document.body.innerHTML = ""
})

describe("ColorPicker", () => {
  for (const variant of ["input", "swatch"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${variant} trigger, ${size}`, async () => {
        await expectParity(
          <RC.ColorPicker aria-label="Accent color" variant={variant} size={size} defaultValue="#3366FF" name="accent" />,
          VC.ColorPicker,
          { ariaLabel: "Accent color", variant, size, defaultValue: "#3366FF", name: "accent" },
          {},
          { ignore: IGNORE },
        )
      })
  test("trigger label, labelled by, invalid, disabled", async () => {
    await expectParity(
      <RC.ColorPicker aria-labelledby="brand" triggerLabel="Brand" invalid disabled />,
      VC.ColorPicker,
      { ariaLabelledby: "brand", triggerLabel: "Brand", invalid: true, disabled: true },
      {},
      { ignore: IGNORE },
    )
  })
  test("inline panel", async () => {
    await expectParity(
      <RC.ColorPicker variant="inline" aria-label="Fill" title="Fill" defaultValue="#808080" swatches={SWATCHES} hexPlaceholder="#000000">
        <p>Reset</p>
      </RC.ColorPicker>,
      VC.ColorPicker,
      { variant: "inline", ariaLabel: "Fill", title: "Fill", defaultValue: "#808080", swatches: SWATCHES, hexPlaceholder: "#000000" },
      { default: () => h("p", "Reset") },
      { ignore: IGNORE },
    )
  })
  test("open Popover", async () => {
    await expectClientParity(
      <RC.ColorPicker aria-label="Accent" defaultOpen defaultValue="#2563eb" swatches={SWATCHES} title="Accent" showHexField={false} />,
      VC.ColorPicker,
      { ariaLabel: "Accent", defaultOpen: true, defaultValue: "#2563eb", swatches: SWATCHES, title: "Accent", showHexField: false },
      {},
      // The panel's own primitive names it after the trigger in Vue.
      { ignore: new RegExp(`${IGNORE.source}|^aria-labelledby$`) },
    )
  })
})

describe("ColorPicker behavior", () => {
  const thumbs = () => [...document.querySelectorAll<HTMLElement>('[role="slider"]')]
  test("arrow keys move the area and the hue, and each step commits", async () => {
    const wrapper = mount(VC.ColorPicker, { props: { variant: "inline", ariaLabel: "Fill", defaultValue: "#ff0000" }, attachTo: document.body })
    await nextTick()
    const [area, hue] = thumbs()
    area.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["#fc0000"])
    expect(wrapper.emitted("commit")?.at(-1)).toEqual(["#fc0000"])
    expect(area.getAttribute("aria-valuetext")).toBe("#fc0000, brightness 99%")
    hue.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }))
    await nextTick()
    expect(hue.getAttribute("aria-valuenow")).toBe("359")
    wrapper.unmount()
  })
  test("a typed hex applies on Enter, a bad one shows the error", async () => {
    const wrapper = mount(VC.ColorPicker, { props: { variant: "inline", ariaLabel: "Fill", hexError: "Not a color" }, attachTo: document.body })
    await nextTick()
    const input = document.querySelector<HTMLInputElement>('[data-slot="color-picker-hex"] input')!
    input.value = "zz"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()
    expect(document.querySelector('[role="alert"]')?.textContent).toBe("Not a color")
    input.value = "#0f0"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    await nextTick()
    expect(wrapper.emitted("commit")?.at(-1)).toEqual(["#00ff00"])
    expect(input.value).toBe("#00ff00")
    wrapper.unmount()
  })
  test("a preset picks its color", async () => {
    const wrapper = mount(VC.ColorPicker, { props: { variant: "inline", ariaLabel: "Fill", swatches: SWATCHES }, attachTo: document.body })
    await nextTick()
    document.querySelector<HTMLButtonElement>('[aria-label="#2563eb"]')!.click()
    await flushPromises()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["#2563eb"])
    expect(document.querySelector('[aria-label="#2563eb"]')!.getAttribute("aria-pressed")).toBe("true")
    wrapper.unmount()
  })
  test("follows v-model:value", async () => {
    const wrapper = mount(VC.ColorPicker, { props: { ariaLabel: "Fill", value: "#111111" }, attachTo: document.body })
    await wrapper.setProps({ value: "#ABCDEF" })
    expect(document.querySelector('[data-slot="color-picker-trigger"]')!.getAttribute("aria-label")).toBe("Fill, #abcdef")
    wrapper.unmount()
  })
})
