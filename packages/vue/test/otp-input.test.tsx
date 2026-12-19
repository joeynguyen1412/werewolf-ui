import { mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { OtpInput as ReactOtpInput } from "@/registry/werewolf/ui/otp-input"
import { OtpInput } from "@/registry/werewolf/vue/ui/otp-input"
import { expectParity } from "./helpers/parity"

describe("OtpInput", () => {
  test.each([
    ["joined, empty", {}],
    ["joined, size md, partly filled", { size: "md", defaultValue: "12a3" }],
    ["split, size xl", { variant: "split", size: "xl", defaultValue: "1234" }],
    ["split, odd length, letters", { variant: "split", length: 5, pattern: "alphanumeric", defaultValue: "ab-1" }],
    ["invalid", { invalid: true, defaultValue: "999" }],
    ["disabled, with a class", { disabled: true, defaultValue: "12", class: "mx-auto" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactOtpInput aria-label="Code" name="code" {...(rest as object)} className={className as string | undefined} />, OtpInput, { "aria-label": "Code", name: "code", ...props })
  })

  test("the input takes the field's attributes, filters typing and emits complete once", async () => {
    const wrapper = mount(OtpInput, { props: { length: 4 }, attrs: { "aria-label": "Code", name: "code" } })
    const input = wrapper.find("input")
    expect(input.attributes("aria-label")).toBe("Code")
    expect(input.attributes("autocomplete")).toBe("one-time-code")
    await input.trigger("focus")
    expect(wrapper.findAll('[data-slot="otp-input-slot"]')[0].attributes("data-active")).toBe("true")
    await input.setValue("1a2")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["12"])
    await input.setValue("12345")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["1234"])
    expect(wrapper.emitted("complete")).toEqual([["1234"]])
  })
})
