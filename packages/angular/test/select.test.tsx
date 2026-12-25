import { describe, expect, test } from "vitest"
import { IconWorld as RWorld } from "@tabler/icons-react"

import * as RS from "@/registry/werewolf/ui/select"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

// The two write the trigger's own bookkeeping (dir, the listbox it controls, the popup it opens) differently.
const IGNORE = /^(?:dir|aria-controls|aria-autocomplete|aria-haspopup|data-state|tabindex|style|data-aria-hidden|aria-hidden|data-dismissable-layer|aria-labelledby|data-side|data-align|data-highlighted)$/

// jsdom lays nothing out, so the lists' scrolling calls get no-ops.
Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false

const options = ["Hà Nội", "Đà Nẵng", "Huế"]

describe("Select trigger", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    for (const variant of ["placeholder", "value", "icon", "invalid", "disabled"] as const)
      test(`${size}, ${variant}`, async () => {
        const value = variant === "value" ? "Huế" : undefined
        await (value ? sameOnPage : sameAsReact)(
          <RS.Select value={value} disabled={variant === "disabled"}>
            <RS.SelectTrigger size={size} invalid={variant === "invalid"} aria-label="City" leadingIcon={variant === "icon" ? <RWorld /> : undefined}>
              <RS.SelectValue placeholder="Pick a city" />
            </RS.SelectTrigger>
            <RS.SelectContent>{options.map((o) => <RS.SelectItem key={o} value={o}>{o}</RS.SelectItem>)}</RS.SelectContent>
          </RS.Select>,
          { ignore: IGNORE },
        )
      })
})

describe("Select list", () => {
  test("open, with groups", async () => {
    await sameOnPage(<RS.Select open defaultValue="Huế">
        <RS.SelectTrigger aria-label="City"><RS.SelectValue /></RS.SelectTrigger>
        <RS.SelectContent className="max-h-80">
          <RS.SelectGroup>
            <RS.SelectLabel>North</RS.SelectLabel>
            <RS.SelectItem value="Hà Nội">Hà Nội</RS.SelectItem>
          </RS.SelectGroup>
          <RS.SelectSeparator />
          <RS.SelectGroup>
            <RS.SelectLabel>Central</RS.SelectLabel>
            <RS.SelectItem value="Huế">Huế</RS.SelectItem>
            <RS.SelectItem value="Đà Nẵng" disabled>Đà Nẵng</RS.SelectItem>
          </RS.SelectGroup>
        </RS.SelectContent>
      </RS.Select>, { ignore: IGNORE })
  })
})
