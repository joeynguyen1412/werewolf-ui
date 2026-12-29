import { afterEach, describe, expect, test, vi } from "vitest"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogTitle } from "@/registry/werewolf/angular/ui/alert-dialog"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger, Portal } from "@/registry/werewolf/angular/ui/dialog"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/registry/werewolf/angular/ui/hover-card"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/registry/werewolf/angular/ui/popover"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/angular/ui/sheet"
import { $, key, show, wait } from "./helpers/act"

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!
/** jsdom has no PointerEvent; a MouseEvent with the pointer fields stands in for it. */
const pointer = (type: string, init: MouseEventInit = {}, fields: object = {}) =>
  Object.assign(new MouseEvent(type, { bubbles: !/enter|leave/.test(type), cancelable: true, ...init }), { pointerId: 1, isPrimary: true, pointerType: "mouse", ...fields })

afterEach(() => vi.useRealTimers())

describe("Dialog", () => {
  const imports = [Button, Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger, Portal]
  const template = `<main><ng-container wwDialog [(open)]="open" [modal]="modal"><button wwButton wwDialogTrigger>Edit</button>
    <ww-dialog-content *wwPortal [dismissible]="dismissible" (escape)="escape($event)" (interactOutside)="outside($event)" (closeAutoFocus)="closing($event)">
      <h2 wwDialogTitle>Rename</h2><input aria-label="Name" /><button wwButton wwDialogClose>Cancel</button>
    </ww-dialog-content></ng-container><button id="other">Other</button></main>`
  const fields = { open: false, modal: true, dismissible: true, escape: (_: unknown) => {}, outside: (_: unknown) => {}, closing: (_: Event) => {} }
  const open = async (over: Partial<typeof fields> = {}) => {
    const shown = show(imports, template, { ...fields, ...over })
    slot("dialog-trigger").focus()
    slot("dialog-trigger").click()
    shown.draw()
    await wait(10)
    return shown
  }

  test("opens from its trigger, moves focus in, and hides the page behind", async () => {
    const { host, state } = await open()
    expect(state.open).toBe(true)
    expect(slot("dialog-trigger").getAttribute("aria-expanded")).toBe("true")
    expect(slot("dialog-trigger").getAttribute("aria-controls")).toBe(slot("dialog-content").id)
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Name")
    expect(host.getAttribute("aria-hidden")).toBe("true")
    expect(document.body.style.overflow).toBe("hidden")
    expect(document.body.style.pointerEvents).toBe("none")
  })

  test("Escape closes it, gives the page back and returns focus to the trigger", async () => {
    const { host, state, draw } = await open()
    key(document.activeElement as HTMLElement, "Escape")
    draw()
    await wait(10)
    expect(state.open).toBe(false)
    expect(slot("dialog-content")).toBeNull()
    expect(host.hasAttribute("aria-hidden")).toBe(false)
    expect(document.body.style.overflow).toBe("")
    expect(document.body.style.pointerEvents).toBe("")
    expect(document.activeElement).toBe(slot("dialog-trigger"))
  })

  test.each([
    ["the corner button", "dialog-close-button"],
    ["its own Cancel", "dialog-close"],
  ])("%s closes it", async (_, name) => {
    const { state } = await open()
    slot(name).click()
    expect(state.open).toBe(false)
  })

  test("a press on the scrim closes it, unless it is not dismissible or the app says no", async () => {
    const press = async (over: Partial<typeof fields>) => {
      const { state, destroy } = await open(over)
      slot("dialog-overlay").dispatchEvent(pointer("pointerdown"))
      const { open: still } = state
      destroy()
      return still
    }
    expect(await press({})).toBe(false)
    expect(await press({ dismissible: false })).toBe(true)
    expect(await press({ outside: (event) => (event as Event).preventDefault() })).toBe(true)
  })

  test("the app can keep it open on Escape and choose what takes focus after it", async () => {
    const kept = await open({ escape: (event) => (event as Event).preventDefault() })
    key(document.activeElement as HTMLElement, "Escape")
    expect(kept.state.open).toBe(true)
    kept.destroy()
    const { draw } = await open({ closing: (event) => (event.preventDefault(), $(document, "#other").focus()) })
    slot("dialog-close").click()
    draw()
    await wait(10)
    expect(document.activeElement?.id).toBe("other")
  })

  test("Tab goes round inside it, and focus that lands outside comes back", async () => {
    await open()
    slot("dialog-close-button").focus()
    key(slot("dialog-close-button"), "Tab")
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Name")
    $(document, "#other").focus()
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Name")
  })

  test("without modal the page behind stays in use, and focus there closes it", async () => {
    const { host, state } = await open({ modal: false })
    expect(slot("dialog-overlay")).toBeNull()
    expect(host.hasAttribute("aria-hidden")).toBe(false)
    expect(document.body.style.pointerEvents).toBe("")
    $(document, "#other").focus()
    expect(state.open).toBe(false)
  })
})

test("AlertDialog: Cancel takes focus, a press outside does nothing, and Action runs its handler and closes", async () => {
  const { state, draw } = show(
    [AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogTitle, Button, Portal],
    `<ng-container wwAlertDialog [(open)]="open"><ww-alert-dialog-content *wwPortal><h2 wwAlertDialogTitle>Delete?</h2>
      <div wwAlertDialogFooter><button wwButton wwAlertDialogCancel>Cancel</button><button wwButton wwAlertDialogAction (click)="press($event)">Delete</button></div></ww-alert-dialog-content></ng-container>`,
    { open: true, ran: 0, keep: true, press(event: Event) {
      this.ran++
      if (this.keep) event.preventDefault()
    } },
  )
  await wait(10)
  expect(document.activeElement).toBe(slot("alert-dialog-cancel"))
  slot("alert-dialog-overlay").dispatchEvent(pointer("pointerdown"))
  expect(state.open).toBe(true)
  slot("alert-dialog-action").click()
  expect([state.ran, state.open]).toEqual([1, true])
  state.keep = false
  slot("alert-dialog-action").click()
  draw()
  expect([state.ran, state.open]).toEqual([2, false])
})

describe("Popover", () => {
  const imports = [Button, Popover, PopoverClose, PopoverContent, PopoverTrigger, Portal]
  const template = `<ng-container wwPopover [(open)]="open"><button wwButton wwPopoverTrigger>Filter</button><ww-popover-content *wwPortal>Body<button wwPopoverClose>Done</button></ww-popover-content></ng-container><button id="other">Other</button>`

  test("opens, and its trigger, Done and a press outside close it", async () => {
    const { state, draw } = show(imports, template, { open: false })
    const closers: [string, () => void][] = [
      ["trigger", () => (slot("popover-trigger").dispatchEvent(pointer("pointerdown")), slot("popover-trigger").click())],
      ["done", () => slot("popover-close").click()],
      ["outside", () => $(document, "#other").dispatchEvent(pointer("pointerdown"))],
    ]
    for (const [name, close] of closers) {
      slot("popover-trigger").click()
      draw()
      await wait(10)
      expect(slot("popover-content").textContent, name).toBe("BodyDone")
      close()
      draw()
      expect(state.open, name).toBe(false)
      expect(slot("popover-content"), name).toBeNull()
    }
  })

  test("opened again before it has left, it gives focus back like any other time", async () => {
    // A press outside leaves focus where it lands, which holds for that one closing only.
    const { state, draw } = show(imports, template.replace("*wwPortal", '*wwPortal style="animation-name: leave"'), { open: false })
    slot("popover-trigger").click()
    draw()
    await wait(10)
    $(document, "#other").dispatchEvent(pointer("pointerdown"))
    draw()
    expect([state.open, slot("popover-content") !== null]).toEqual([false, true])
    slot("popover-trigger").click()
    draw()
    slot("popover-content").focus()
    key(slot("popover-content"), "Escape")
    draw()
    slot("popover-content").dispatchEvent(new Event("animationend"))
    await wait(10)
    expect([slot("popover-content"), document.activeElement]).toEqual([null, slot("popover-trigger")])
  })

  test("a popover opened from a dialog closes first, and the dialog stays", async () => {
    const { state, draw } = show(
      [...imports, Dialog, DialogContent, DialogTitle],
      `<ng-container wwDialog [(open)]="dialog"><ww-dialog-content *wwPortal><h2 wwDialogTitle>Filters</h2>${template}</ww-dialog-content></ng-container>`,
      { dialog: true, open: false },
    )
    await wait(10)
    slot("popover-trigger").click()
    draw()
    await wait(10)
    slot("popover-content").dispatchEvent(pointer("pointerdown"))
    expect([state.dialog, state.open]).toEqual([true, true])
    key(slot("popover-content"), "Escape")
    draw()
    expect([state.dialog, state.open]).toEqual([true, false])
    key(document.body, "Escape")
    expect(state.dialog).toBe(false)
  })

  test("modal Popover keeps trigger pointer-events auto and closes on trigger tap even when interactOutside prevents default", async () => {
    const { state, draw } = show(
      imports,
      `<ng-container wwPopover [(open)]="open" [modal]="true"><button wwButton wwPopoverTrigger>Filter</button><ww-popover-content *wwPortal (interactOutside)="outside($event)">Body</ww-popover-content></ng-container>`,
      { open: false, heard: 0, outside(event: Event) {
        this.heard++
        event.preventDefault()
      } },
    )
    slot("popover-trigger").click()
    draw()
    await wait(10)
    expect(slot("popover-trigger").style.pointerEvents).toBe("auto")
    slot("popover-trigger").dispatchEvent(pointer("pointerdown", {}, { pointerType: "touch" }))
    slot("popover-trigger").dispatchEvent(pointer("pointerup", {}, { pointerType: "touch" }))
    slot("popover-trigger").click()
    draw()
    await wait(10)
    expect(state.open).toBe(false)
    expect(state.heard).toBe(0)
    expect(slot("popover-trigger").style.pointerEvents).toBe("")
  })
})

test("Sheet: a drag down past the release rule closes a bottom sheet", async () => {
  const { state } = show([Portal, Sheet, SheetContent, SheetTitle], '<ng-container wwSheet [(open)]="open"><ww-sheet-content *wwPortal side="bottom"><h2 wwSheetTitle>Share</h2></ww-sheet-content></ng-container>', { open: true })
  await wait(20)
  const handle = slot("sheet-handle-row")
  const drag = (type: string, clientY: number) => {
    const event = pointer(type, { clientY, button: 0 }, { pointerType: "touch" })
    Object.defineProperty(event, "timeStamp", { value: 0 })
    handle.dispatchEvent(event)
  }
  drag("pointerdown", 100)
  drag("pointermove", 150)
  expect(slot("sheet-content").dataset["swipe"]).toBe("dragging")
  drag("pointermove", 300)
  drag("pointerup", 300)
  expect(state.open).toBe(false)
})

describe("HoverCard", () => {
  const card = () =>
    show(
      [HoverCard, HoverCardContent, HoverCardTrigger, Portal],
      '<ng-container wwHoverCard [(open)]="open" openDelay="100" closeDelay="50"><a wwHoverCardTrigger href="/linh">Linh</a><ww-hover-card-content *wwPortal>Card</ww-hover-card-content></ng-container>',
      { open: false },
    )

  test("opens after the hover delay and closes after leaving", () => {
    vi.useFakeTimers()
    const { host, state } = card()
    const trigger = $(host, "a")
    trigger.dispatchEvent(pointer("pointerenter"))
    vi.advanceTimersByTime(99)
    expect(state.open).toBe(false)
    vi.advanceTimersByTime(1)
    expect(state.open).toBe(true)
    trigger.dispatchEvent(pointer("pointerleave"))
    vi.advanceTimersByTime(50)
    expect(state.open).toBe(false)
  })

  test("Escape closes it, and the focus it gives back does not open it again", async () => {
    const { state, host, draw } = card()
    $(host, "a").focus()
    await wait(110)
    expect(state.open).toBe(true)
    draw()
    await wait(10)
    ;(document.activeElement as HTMLElement).blur()
    key(document.body, "Escape")
    expect(document.activeElement).toBe($(host, "a"))
    await wait(120)
    expect(state.open).toBe(false)
  })

  test("a touch does not open it", () => {
    vi.useFakeTimers()
    const { host, state } = card()
    const trigger = $(host, "a")
    trigger.dispatchEvent(pointer("pointerenter", {}, { pointerType: "touch" }))
    trigger.dispatchEvent(pointer("pointerdown", {}, { pointerType: "touch" }))
    trigger.dispatchEvent(new FocusEvent("focus"))
    vi.advanceTimersByTime(1000)
    expect(state.open).toBe(false)
  })
})
