// @vitest-environment jsdom
// A Dialog, Sheet or AlertDialog leaves alone an Escape that an earlier handler of the app already took.
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, test } from "vitest"

import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const layers = { Dialog: [Dialog, DialogContent, DialogTitle], Sheet: [Sheet, SheetContent, SheetTitle], AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle] } as const

afterEach(() => {
  document.body.innerHTML = ""
})

const open = () => document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length
const escape = () =>
  act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })))

describe("an Escape the app took first", () => {
  for (const name of Object.keys(layers) as (keyof typeof layers)[])
    test(`${name}: it stays open, and the next Escape closes it`, async () => {
      const [Root, Content, Title] = layers[name] as typeof layers.Dialog
      let take = true
      const handler = (event: KeyboardEvent) => {
        if (take && event.key === "Escape") event.preventDefault()
      }
      window.addEventListener("keydown", handler, true)
      const root = createRoot(document.body.appendChild(document.createElement("div")))
      await act(async () =>
        root.render(
          <Root defaultOpen>
            <Content aria-describedby={undefined}>
              <Title>First</Title>
              <input />
            </Content>
          </Root>,
        ),
      )
      await escape()
      expect(open()).toBe(1)
      take = false
      await escape()
      expect(open()).toBe(0)
      await act(async () => root.unmount())
      window.removeEventListener("keydown", handler, true)
    })
})
