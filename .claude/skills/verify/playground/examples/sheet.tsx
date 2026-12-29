import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/ui/dialog"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

type SheetProps = {
  open?: boolean
  defaultOpen?: boolean
  uncontrolled?: boolean
  side?: "top" | "right" | "bottom" | "left"
  size?: "sm" | "md" | "lg" | "full"
  modal?: boolean
  swipeToDismiss?: boolean
  showCloseButton?: boolean
  tall?: boolean
  nested?: boolean
  nestedOpen?: boolean
  mounted?: boolean
  pageTall?: boolean
  instant?: boolean
}

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: SheetProps; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [props, setProps] = useState<SheetProps>({ open: false, nestedOpen: false, mounted: true, ...scene.scenarioProps })
  scene.set = next => setProps(current => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp(next => scene.set(next)))
  const { open, defaultOpen, uncontrolled, side = "bottom", size = "md", modal = true, swipeToDismiss = true, showCloseButton = true, tall = false, nested = false, nestedOpen = false, mounted = true, pageTall = false, instant = false } = props
  const noMotion = instant ? "transition-none! animate-none!" : undefined

  return mounted ? (
    <div>
      <div className="sticky top-0 flex gap-sm">
        <button type="button" id="outside-before">Outside before</button>
        <Sheet {...(uncontrolled ? { defaultOpen } : { open })} modal={modal} onOpenChange={value => app.change("open", value)}>
          <SheetTrigger id="sheet-trigger">Open sheet</SheetTrigger>
          <SheetContent side={side} size={size} swipeToDismiss={swipeToDismiss} showCloseButton={showCloseButton} className={noMotion}>
            <SheetHeader>
              <SheetTitle>Edit details</SheetTitle>
              <SheetDescription>Review and update settings.</SheetDescription>
            </SheetHeader>
            <input id="sheet-input" aria-label="Sheet name" />
            <div data-sheet-swipe-ignore id="swipe-ignore">Blocked drag area</div>
            <p id="selectable-text">Selectable content inside the sheet body.</p>
            {nested && (
              <Dialog open={nestedOpen} onOpenChange={value => app.change("nestedOpen", value)}>
                <DialogTrigger id="nested-trigger">Open nested</DialogTrigger>
                <DialogContent className={noMotion}>
                  <DialogHeader>
                    <DialogTitle>Nested dialog</DialogTitle>
                    <DialogDescription>Nested overlay content.</DialogDescription>
                  </DialogHeader>
                  <input id="nested-input" aria-label="Nested name" />
                </DialogContent>
              </Dialog>
            )}
            {tall && Array.from({ length: 24 }, (_, i) => (
              <p key={i} data-tall-row={i}>Row {i + 1} with enough content to overflow the resting detent.</p>
            ))}
            <SheetFooter>
              <SheetClose id="sheet-close">Done</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <button type="button" id="outside-after">Outside after</button>
      </div>
      {pageTall && <div style={{ height: "2000px" }} aria-hidden="true" />}
    </div>
  ) : null
}
