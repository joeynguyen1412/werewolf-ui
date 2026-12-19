import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import * as R from "@/registry/werewolf/ui/input"
import { Input, InputGroup, InputGroupAddon, InputGroupButton } from "@/registry/werewolf/vue/ui/input"
import { expectParity } from "./helpers/parity"

const icon = <svg data-icon="search" />
const vicon = () => h("svg", { "data-icon": "search" })

describe("Input", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`bare ${size}`, async () => {
      await expectParity(<R.Input size={size} placeholder="Email" />, Input, { size, placeholder: "Email" })
    })
  test.each([
    [{ type: "number" }, { type: "number" }],
    [{ invalid: true, "aria-describedby": "err" }, { invalid: true, "aria-describedby": "err" }],
    [{ disabled: true, defaultValue: "x" }, { disabled: true, defaultValue: "x" }],
    [{ className: "w-64" }, { class: "w-64" }],
    [{ loading: true }, { loading: true }],
    [{ clearable: true, defaultValue: "abc", clearLabel: "Clear search", type: "search" }, { clearable: true, defaultValue: "abc", clearLabel: "Clear search", type: "search" }],
    [{ type: "password", showPasswordToggle: true }, { type: "password", showPasswordToggle: true }],
    [{ leadingText: "https://", trailingText: ".com", size: "xl" }, { leadingText: "https://", trailingText: ".com", size: "xl" }],
    [{ leadingText: "USD", disabled: true }, { leadingText: "USD", disabled: true }],
  ] as const)("%o", async (reactProps, vueProps) => {
    await expectParity(<R.Input {...(reactProps as object)} />, Input, vueProps)
  })
  test("icons on both sides", async () => {
    await expectParity(<R.Input leadingIcon={icon} trailingIcon={icon} />, Input, {}, { "leading-icon": vicon, "trailing-icon": vicon })
  })
  test("inside an InputGroup with an addon and a button", async () => {
    await expectParity(
      <R.InputGroup size="lg" className="w-80">
        <R.Input className="font-mono" />
        <R.InputGroupAddon>K</R.InputGroupAddon>
        <R.InputGroupButton iconOnly aria-label="Copy">C</R.InputGroupButton>
      </R.InputGroup>,
      InputGroup,
      { size: "lg", class: "w-80" },
      {
        default: () => [
          h(Input, { class: "font-mono" }),
          h(InputGroupAddon, null, () => "K"),
          h(InputGroupButton, { iconOnly: true, "aria-label": "Copy" }, () => "C"),
        ],
      },
    )
  })
  test("v-model, clear and the password toggle", async () => {
    const wrapper = mount(Input, { props: { modelValue: "abc", clearable: true } })
    expect(wrapper.get("input").element.value).toBe("abc")
    await wrapper.get('[data-slot="input-clear"]').trigger("click")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([""])
    expect(wrapper.emitted("clear")).toHaveLength(1)
    const password = mount(Input, { props: { type: "password", showPasswordToggle: true } })
    await password.get('[data-slot="input-password-toggle"]').trigger("click")
    expect(password.get("input").attributes("type")).toBe("text")
    expect(password.get('[data-slot="input-password-toggle"]').attributes("aria-pressed")).toBe("true")
  })
})
