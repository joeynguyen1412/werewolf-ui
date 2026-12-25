import { describe, expect, test } from "vitest"

import * as RA from "@/registry/werewolf/ui/alert-dialog"
import * as RP from "@/registry/werewolf/ui/popover"
import { sameOnPage } from "./helpers/from-react"

// Focus guards, the scroll lock and where the panel is placed are each primitive's own. The Svelte primitive also marks
// a modal panel aria-modal, where the React one hides the page behind with aria-hidden.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|aria-modal|data-dismissable-layer|dir|data-side|data-align|style)$/

describe("AlertDialog", () => {
  for (const size of ["sm", "md"] as const)
    test(`open, ${size}`, async () => {
      await sameOnPage(<RA.AlertDialog open>
          <RA.AlertDialogContent size={size}>
            <RA.AlertDialogHeader>
              <RA.AlertDialogMedia>!</RA.AlertDialogMedia>
              <RA.AlertDialogTitle>Delete project?</RA.AlertDialogTitle>
              <RA.AlertDialogDescription>This cannot be undone.</RA.AlertDialogDescription>
            </RA.AlertDialogHeader>
            <RA.AlertDialogFooter>
              <RA.AlertDialogCancel>Cancel</RA.AlertDialogCancel>
              <RA.AlertDialogAction>Delete project</RA.AlertDialogAction>
            </RA.AlertDialogFooter>
          </RA.AlertDialogContent>
        </RA.AlertDialog>, { ignore: IGNORE })
    })
})

// The Svelte primitive also names the panel by its trigger (aria-labelledby); the React one leaves it unnamed.
const POPOVER_IGNORE = new RegExp(`${IGNORE.source}|^aria-labelledby$`)

describe("Popover", () => {
  test("open", async () => {
    await sameOnPage(<RP.Popover open>
        <RP.PopoverTrigger>Filter</RP.PopoverTrigger>
        <RP.PopoverContent className="w-80">
          Body<RP.PopoverClose>Done</RP.PopoverClose>
        </RP.PopoverContent>
      </RP.Popover>, { ignore: POPOVER_IGNORE })
  })
})
