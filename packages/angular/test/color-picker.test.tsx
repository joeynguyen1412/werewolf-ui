import { describe, test } from "vitest"

import * as RC from "@/registry/werewolf/ui/color-picker"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

const IGNORE = /^(?:style|tabindex|data-dismissable-layer|data-aria-hidden|aria-hidden|aria-controls|aria-haspopup|aria-expanded|data-state|data-side|data-align|dir|id)$/
const SWATCHES = ["#e11d48", "#2563eb", "#16a34a"]

describe("ColorPicker", () => {
  for (const variant of ["input", "swatch"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${variant} trigger, ${size}`, async () => {
        await sameAsReact(<RC.ColorPicker aria-label="Accent color" variant={variant} size={size} defaultValue="#3366FF" name="accent" />, { ignore: IGNORE })
      })
  test("trigger label, labelled by, invalid, disabled", async () => {
    await sameAsReact(<RC.ColorPicker aria-labelledby="brand" triggerLabel="Brand" invalid disabled />, { ignore: new RegExp(`${IGNORE.source}|^aria-labelledby$`) })
  })
  test("inline panel", async () => {
    await sameAsReact(<RC.ColorPicker variant="inline" aria-label="Fill" title="Fill" defaultValue="#808080" swatches={SWATCHES} hexPlaceholder="#000000">
        <p>Reset</p>
      </RC.ColorPicker>, { ignore: IGNORE })
  })
  test("open Popover", async () => {
    await sameOnPage(<RC.ColorPicker aria-label="Accent" defaultOpen defaultValue="#2563eb" swatches={SWATCHES} title="Accent" showHexField={false} />, { ignore: new RegExp(`${IGNORE.source}|^aria-labelledby$`) })
  })
})
