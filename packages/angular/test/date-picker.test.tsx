import { describe, test } from "vitest"

import * as RD from "@/registry/werewolf/ui/date-picker"
import { sameAsReact } from "./helpers/from-react"

const IGNORE = /^(?:aria-controls|aria-haspopup|aria-expanded|data-state)$/
const DAY = new Date(2026, 11, 9)

describe("DatePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`empty, ${size}`, async () => {
      await sameAsReact(<RD.DatePicker size={size} />, { ignore: IGNORE })
    })
  test("a picked date, labelled and described", async () => {
    const props = { defaultValue: DAY, "aria-label": "Due date", "aria-describedby": "hint" }
    // The trigger points at its value span, which has no data-slot.
    await sameAsReact(<RD.DatePicker {...props} />, { ignore: new RegExp(`${IGNORE.source}|^aria-describedby$`) })
  })
  test("a range, disabled", async () => {
    const value = { from: DAY, to: new Date(2026, 11, 14) }
    await sameAsReact(<RD.DatePicker mode="range" defaultValue={value} disabled placeholder="Dates" />, { ignore: IGNORE })
  })
})
