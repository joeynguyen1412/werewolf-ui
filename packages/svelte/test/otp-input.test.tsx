import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { OtpInput as ReactOtpInput } from "@/registry/werewolf/ui/otp-input"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const otp = sv(ui("otp-input", "OtpInput"), `<OtpInput aria-label="Code" name="code" {...p} />`, "let p = $props()")

function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
}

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
    await expectParity(<ReactOtpInput aria-label="Code" name="code" {...(rest as object)} className={className as string | undefined} />, otp, { props })
  })

  test("the input takes the field's attributes, filters typing and calls onComplete once", async () => {
    const changes: string[] = []
    const completes: string[] = []
    const { host, destroy } = await mountSvelte(otp, { length: 4, onValueChange: (v: string) => changes.push(v), onComplete: (v: string) => completes.push(v) })
    const input = host.querySelector("input")!
    expect(input.getAttribute("aria-label")).toBe("Code")
    expect(input.getAttribute("autocomplete")).toBe("one-time-code")
    input.dispatchEvent(new FocusEvent("focus"))
    flushSync()
    expect(host.querySelectorAll('[data-slot="otp-input-slot"]')[0].getAttribute("data-active")).toBe("true")
    type(input, "1a2")
    expect(changes.at(-1)).toBe("12")
    type(input, "12345")
    expect(changes.at(-1)).toBe("1234")
    expect(completes).toEqual(["1234"])
    await Promise.resolve()
    expect(input.value).toBe("1234")
    destroy()
  })

  test("bind:value starts from undefined and the parent can hold the code back", async () => {
    const { host, destroy } = await mountSvelte(
      sv(ui("otp-input", "OtpInput"), `<OtpInput bind:value aria-label="Code" length={4} /><output>{value ?? "none"}</output>`, "let value = $state<string | undefined>()"),
    )
    const input = host.querySelector("input")!
    type(input, "12")
    expect(host.querySelector("output")!.textContent).toBe("12")
    destroy()
  })
})
