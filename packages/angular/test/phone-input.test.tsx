import { describe, expect, test } from "vitest"

import * as RF from "@/registry/werewolf/ui/field"
import * as RP from "@/registry/werewolf/ui/phone-input"
import { sameAsReact } from "./helpers/from-react"

// The trigger points at the list by id before the list is on the page; each framework makes up its own.
const IGNORE = /^(?:aria-controls|aria-activedescendant|style)$/

Element.prototype.scrollIntoView ||= () => {}
const settle = async () => {
  flushSync()
  await tick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  flushSync()
}

describe("PhoneInput", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`${size}`, async () => {
      await sameAsReact(<RP.PhoneInput size={size} defaultCountry="VN" placeholder="901 234 567" />, { ignore: IGNORE })
    })

  for (const state of ["invalid", "disabled", "readOnly", "required"] as const)
    test(state, async () => {
      await sameAsReact(<RP.PhoneInput defaultValue="123" name="phone" {...{ [state]: true }} />, { ignore: IGNORE })
    })

  test("in a Field, with an allowlist and an error", async () => {
    await sameAsReact(<RF.Field invalid>
        <RF.FieldLabel>Phone number</RF.FieldLabel>
        <RF.FieldControl>
          <RP.PhoneInput defaultCountry="th" countries={["VN", "SG", "TH"]} />
        </RF.FieldControl>
        <RF.FieldError>Enter a valid phone number.</RF.FieldError>
      </RF.Field>, { ignore: IGNORE })
  })
})
