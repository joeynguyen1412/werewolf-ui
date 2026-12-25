import { describe, test } from "vitest"

import { NumberInput as RNumberInput } from "@/registry/werewolf/ui/number-input"
import { sameAsReact } from "./helpers/from-react"

describe("NumberInput", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`${size}, a value with buttons`, async () => {
      await sameAsReact(<RNumberInput size={size} defaultValue={1234.5} min={0} max={5000} step={0.5} locale="en-US" aria-label="Amount" />)
    })

  test("leading and trailing text, scrub, a form name, at the minimum", async () => {
    await sameAsReact(<RNumberInput defaultValue={0} min={0} leadingText="$" trailingText="USD" scrub name="price" locale="en-US" />)
  })

  test("empty, disabled, read-only, invalid", async () => {
    await sameAsReact(<RNumberInput disabled locale="en-US" />)
    await sameAsReact(<RNumberInput readOnly defaultValue={3} scrub locale="en-US" />)
    await sameAsReact(<RNumberInput invalid showStepButtons={false} locale="vi-VN" defaultValue={1500.25} />)
  })
})
