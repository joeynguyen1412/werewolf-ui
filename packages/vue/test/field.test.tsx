import { describe, expect, test } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"

import * as RF from "@/registry/werewolf/ui/field"
import { Input as RInput } from "@/registry/werewolf/ui/input"
import * as VF from "@/registry/werewolf/vue/ui/field"
import { Input as VInput } from "@/registry/werewolf/vue/ui/input"
import { expectParity } from "./helpers/parity"

describe("Field", () => {
  for (const orientation of ["vertical", "horizontal"] as const)
    for (const state of ["plain", "required", "disabled", "error"] as const)
      test(`${orientation}, ${state}`, async () => {
        const error = state === "error" ? "Use at least 8 characters." : ""
        await expectParity(
          <RF.Field orientation={orientation} required={state === "required"} disabled={state === "disabled"} name="password">
            <RF.FieldLabel optional={state === "plain"}>Password</RF.FieldLabel>
            <RF.FieldControl><RInput type="password" /></RF.FieldControl>
            <RF.FieldDescription>Eight characters or more.</RF.FieldDescription>
            <RF.FieldError>{error}</RF.FieldError>
          </RF.Field>,
          VF.Field,
          { orientation, required: state === "required", disabled: state === "disabled", name: "password" },
          {
            default: () => [
              h(VF.FieldLabel, { optional: state === "plain" }, () => "Password"),
              h(VF.FieldControl, null, () => h(VInput, { type: "password" })),
              h(VF.FieldDescription, null, () => "Eight characters or more."),
              h(VF.FieldError, null, () => error),
            ],
          },
        )
      })

  test("an error that appears links itself to the control and marks it invalid", async () => {
    const error = ref("")
    const Form = defineComponent(() => () =>
      h(VF.Field, null, () => [
        h(VF.FieldLabel, null, () => "Email"),
        h(VF.FieldControl, null, () => h("input", { type: "email" })),
        h(VF.FieldError, null, () => error.value),
      ]),
    )
    const wrapper = mount(Form, { attachTo: document.body })
    await nextTick()
    const input = () => wrapper.get("input")
    expect(input().attributes("aria-invalid")).toBeUndefined()
    error.value = "Enter an email address."
    await nextTick()
    await nextTick()
    const errorId = wrapper.get('[data-slot="field-error"]').attributes("id")
    expect(input().attributes("aria-describedby")).toBe(errorId)
    expect(input().attributes("aria-invalid")).toBe("true")
    expect(wrapper.get("label").attributes("for")).toBe(input().attributes("id"))
    error.value = ""
    await nextTick()
    await nextTick()
    expect(input().attributes("aria-describedby")).toBeUndefined()
    wrapper.unmount()
  })
})
