import { describe, test } from "vitest"

import { OtpInput as ReactOtpInput } from "@/registry/werewolf/ui/otp-input"
import { sameAsReact } from "./helpers/from-react"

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
    await sameAsReact(<ReactOtpInput aria-label="Code" name="code" {...(rest as object)} className={className as string | undefined} />)
  })
})
