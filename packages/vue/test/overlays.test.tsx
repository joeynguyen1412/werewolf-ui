import { describe, test } from "vitest"
import { h } from "vue"

import * as RA from "@/registry/werewolf/ui/alert-dialog"
import * as RP from "@/registry/werewolf/ui/popover"
import * as VA from "@/registry/werewolf/vue/ui/alert-dialog"
import * as VP from "@/registry/werewolf/vue/ui/popover"
import { expectClientParity } from "./helpers/parity"

const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|data-side|data-align|style)$/

describe("AlertDialog", () => {
  for (const size of ["sm", "md"] as const)
    test(`open, ${size}`, async () => {
      await expectClientParity(
        <RA.AlertDialog open>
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
        </RA.AlertDialog>,
        VA.AlertDialog,
        { open: true },
        {
          default: () =>
            h(VA.AlertDialogContent, { size }, () => [
              h(VA.AlertDialogHeader, null, () => [
                h(VA.AlertDialogMedia, null, () => "!"),
                h(VA.AlertDialogTitle, null, () => "Delete project?"),
                h(VA.AlertDialogDescription, null, () => "This cannot be undone."),
              ]),
              h(VA.AlertDialogFooter, null, () => [h(VA.AlertDialogCancel, null, () => "Cancel"), h(VA.AlertDialogAction, null, () => "Delete project")]),
            ]),
        },
        { ignore: IGNORE },
      )
    })
})

// The Vue primitive also names the panel by its trigger (aria-labelledby); the React one leaves it unnamed.
const POPOVER_IGNORE = new RegExp(`${IGNORE.source}|^aria-labelledby$`)

describe("Popover", () => {
  test("open", async () => {
    await expectClientParity(
      <RP.Popover open>
        <RP.PopoverTrigger>Filter</RP.PopoverTrigger>
        <RP.PopoverContent className="w-80">
          Body<RP.PopoverClose>Done</RP.PopoverClose>
        </RP.PopoverContent>
      </RP.Popover>,
      VP.Popover,
      { open: true },
      {
        default: () => [
          h(VP.PopoverTrigger, null, () => "Filter"),
          h(VP.PopoverContent, { class: "w-80" }, () => ["Body", h(VP.PopoverClose, null, () => "Done")]),
        ],
      },
      { ignore: POPOVER_IGNORE },
    )
  })
})
