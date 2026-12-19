import { describe, expect, test } from "vitest"
import { mount } from "@vue/test-utils"

import { Checkbox as ReactCheckbox } from "@/registry/werewolf/ui/checkbox"
import { Label as ReactLabel } from "@/registry/werewolf/ui/label"
import { Switch as ReactSwitch } from "@/registry/werewolf/ui/switch"
import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import { Label } from "@/registry/werewolf/vue/ui/label"
import { Switch } from "@/registry/werewolf/vue/ui/switch"
import { expectParity } from "./helpers/parity"

describe("Label", () => {
  test.each([
    [{}, {}],
    [{ required: true }, { required: true }],
    [{ optional: true, optionalText: "Tùy chọn" }, { optional: true, optionalText: "Tùy chọn" }],
    [{ disabled: true, htmlFor: "email" }, { disabled: true, for: "email" }],
    [{ tooltip: "Used to sign in", tooltipLabel: "About email" }, { tooltip: "Used to sign in", tooltipLabel: "About email" }],
    [{ tooltip: "Used to sign in", tooltipLabel: "About email", "data-slot": "field-label", className: "w-full" }, { tooltip: "Used to sign in", tooltipLabel: "About email", "data-slot": "field-label", class: "w-full" }],
  ] as const)("%o", async (reactProps, vueProps) => {
    await expectParity(<ReactLabel {...(reactProps as object)}>Email</ReactLabel>, Label, vueProps, { default: () => "Email" })
  })
})

describe("Switch", () => {
  for (const size of ["md", "lg", "xl"] as const)
    for (const checked of [false, true])
      test(`${size} ${checked ? "on" : "off"}`, async () => {
        await expectParity(<ReactSwitch size={size} checked={checked} aria-label="Wi-Fi" />, Switch, { size, checked, "aria-label": "Wi-Fi" })
      })
  test("disabled with a label and a description", async () => {
    await expectParity(
      <ReactSwitch label="Wi-Fi" description="Joins known networks" disabled required defaultChecked className="mt-md" />,
      Switch,
      { label: "Wi-Fi", description: "Joins known networks", disabled: true, required: true, defaultChecked: true, class: "mt-md" },
    )
  })
  test("v-model:checked toggles on press", async () => {
    const wrapper = mount(Switch, { props: { checked: false, "aria-label": "Wi-Fi" } })
    await wrapper.setProps({ "onUpdate:checked": (v: boolean | undefined) => void wrapper.setProps({ checked: v }) })
    await wrapper.get('[data-slot="switch"]').trigger("click")
    expect(wrapper.props("checked")).toBe(true)
    expect(wrapper.get('[data-slot="switch"]').attributes("aria-checked")).toBe("true")
  })
})

describe("Checkbox", () => {
  for (const checked of [false, true, "indeterminate"] as const)
    test(String(checked), async () => {
      await expectParity(<ReactCheckbox checked={checked} aria-label="Done" />, Checkbox, { checked, "aria-label": "Done" })
    })
  test("invalid, labelled, described", async () => {
    await expectParity(
      <ReactCheckbox invalid label="Terms" description="Read them first" required />,
      Checkbox,
      { invalid: true, label: "Terms", description: "Read them first", required: true },
    )
  })
  test("disabled and checked", async () => {
    await expectParity(<ReactCheckbox disabled defaultChecked aria-label="Done" />, Checkbox, { disabled: true, defaultChecked: true, "aria-label": "Done" })
  })
})
