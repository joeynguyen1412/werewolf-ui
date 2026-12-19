import { describe, test } from "vitest"
import { h } from "vue"

import * as R from "@/registry/werewolf/ui/dialog"
import * as V from "@/registry/werewolf/vue/ui/dialog"
import { expectClientParity } from "./helpers/parity"

// Ids, focus guards and the scroll lock are each primitive's own; the parts, classes, roles and names are compared.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|data-reka-focus-guard|data-radix-focus-guard|dir)$/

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
        V.Dialog,
        { open: true },
        {
          default: () =>
            h(V.DialogContent, { size }, () => [
              h(V.DialogHeader, null, () => [h(V.DialogTitle, null, () => "Rename"), h(V.DialogDescription, null, () => "Pick a new name.")]),
              h(V.DialogBody, null, () => "Body"),
              h(V.DialogFooter, { showCloseButton: true }, () => "Save"),
            ]),
        },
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
      V.Dialog,
      { open: true },
      {
        default: () =>
          h(V.DialogContent, { dismissible: false, showCloseButton: false, overlayClass: "backdrop-blur-sm" }, () => [
            h(V.DialogTitle, null, () => "Rename"),
            h(V.DialogDescription, null, () => "Pick a new name."),
          ]),
      },
      { ignore: IGNORE },
    )
  })
})
