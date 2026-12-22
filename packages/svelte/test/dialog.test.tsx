import { describe, test } from "vitest"

import * as R from "@/registry/werewolf/ui/dialog"
import { expectClientParity, sv, ui } from "./helpers/parity"

// Ids, focus guards and the scroll lock are each primitive's own; the parts, classes, roles and names are compared. The
// Svelte primitive also marks the panel aria-modal, where the React one hides the page behind with aria-hidden.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|aria-modal|data-dismissable-layer|dir|style)$/
const parts = ui("dialog", "Dialog", "DialogContent", "DialogHeader", "DialogTitle", "DialogDescription", "DialogBody", "DialogFooter")

describe("Dialog", () => {
  for (const size of ["sm", "md", "lg", "xl", "full"] as const)
    test(`open, ${size}`, async () => {
      await expectClientParity(
        <R.Dialog open>
          <R.DialogContent size={size}>
            <R.DialogHeader>
              <R.DialogTitle>Rename</R.DialogTitle>
              <R.DialogDescription>Pick a new name.</R.DialogDescription>
            </R.DialogHeader>
            <R.DialogBody>Body</R.DialogBody>
            <R.DialogFooter showCloseButton>Save</R.DialogFooter>
          </R.DialogContent>
        </R.Dialog>,
        sv(parts, `<Dialog open>
  <DialogContent size="${size}">
    <DialogHeader><DialogTitle>Rename</DialogTitle><DialogDescription>Pick a new name.</DialogDescription></DialogHeader>
    <DialogBody>Body</DialogBody>
    <DialogFooter showCloseButton>Save</DialogFooter>
  </DialogContent>
</Dialog>`),
        { ignore: IGNORE },
      )
    })
  test("not dismissible, no corner close", async () => {
    await expectClientParity(
      <R.Dialog open>
        <R.DialogContent dismissible={false} showCloseButton={false} overlayClassName="backdrop-blur-sm">
          <R.DialogTitle>Rename</R.DialogTitle>
          <R.DialogDescription>Pick a new name.</R.DialogDescription>
        </R.DialogContent>
      </R.Dialog>,
      sv(parts, `<Dialog open><DialogContent dismissible={false} showCloseButton={false} overlayClass="backdrop-blur-sm"><DialogTitle>Rename</DialogTitle><DialogDescription>Pick a new name.</DialogDescription></DialogContent></Dialog>`),
      { ignore: IGNORE },
    )
  })
})

describe("Dialog, not modal", () => {
  test("draws no scrim, like React", async () => {
    await expectClientParity(
      <R.Dialog open modal={false}>
        <R.DialogContent>
          <R.DialogTitle>Rename</R.DialogTitle>
          <R.DialogDescription>Pick a new name.</R.DialogDescription>
        </R.DialogContent>
      </R.Dialog>,
      sv(parts, `<Dialog open modal={false}><DialogContent><DialogTitle>Rename</DialogTitle><DialogDescription>Pick a new name.</DialogDescription></DialogContent></Dialog>`),
      { ignore: IGNORE },
    )
  })
})
