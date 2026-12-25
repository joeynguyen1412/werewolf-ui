import { describe, test } from "vitest"

import { TimePicker as RTimePicker } from "@/registry/werewolf/ui/time-picker"
import { sameAsReact } from "./helpers/from-react"

const IGNORE = /^(?:aria-controls|aria-expanded|aria-haspopup|data-state)$/

describe("TimePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`placeholder, ${size}`, async () => {
      await sameAsReact(<RTimePicker size={size} />, { ignore: IGNORE })
    })

  test("disabled", async () => {
    await sameAsReact(<RTimePicker disabled placeholder="Giờ" />, { ignore: IGNORE })
  })
})
