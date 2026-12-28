import { afterEach, describe, expect, test, vi } from "vitest"

import { Button } from "@/registry/werewolf/angular/ui/button"
import { Dialog, DialogContent, DialogTitle, Portal } from "@/registry/werewolf/angular/ui/dialog"
import { Toast, ToastAction, Toaster, toast } from "@/registry/werewolf/angular/ui/toast"
import { $, key, show, wait } from "./helpers/act"

const toasts = () => [...document.querySelectorAll<HTMLElement>('[data-slot="toast"][data-state="open"]')]
const titles = () => toasts().map((element) => $(element, '[data-slot="toast-title"]').textContent)
const viewport = () => document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!
const pointer = (type: string, init: MouseEventInit = {}) => Object.assign(new MouseEvent(type, { bubbles: !/enter|leave/.test(type), cancelable: true, button: 0, ...init }), { pointerId: 1, pointerType: "mouse" })
const imports = [Button, Dialog, DialogContent, DialogTitle, Portal, Toast, ToastAction, Toaster]

afterEach(() => {
  toast.dismiss()
  vi.useRealTimers()
})

describe("toast()", () => {
  test("shows, replaces by id and dismisses", async () => {
    const { draw } = show(imports, `<ww-toaster />`)
    const settle = async () => (draw(), await wait(5), draw())
    await settle()
    toast({ id: "saved", title: "Saved", duration: Infinity })
    await settle()
    expect(titles()).toEqual(["Saved"])
    toast({ id: "saved", title: "Saved again", duration: Infinity })
    toast({ title: "Elsewhere", position: "top-center", duration: Infinity })
    await settle()
    // The top-center list comes before the bottom-right one in the page.
    expect(titles()).toEqual(["Elsewhere", "Saved again"])
    expect(document.querySelectorAll('[data-slot="toast-viewport"]')).toHaveLength(2)
    toast.dismiss("saved")
    await settle()
    expect(titles()).toEqual(["Elsewhere"])
    expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1)
  })

  test("only the first Toaster shows them", async () => {
    const { draw } = show(imports, `<ww-toaster /><ww-toaster />`)
    draw()
    toast({ title: "Once", duration: Infinity })
    draw()
    expect(titles()).toEqual(["Once"])
  })

  test("the tag's other attributes reach every list", async () => {
    const { host, draw } = show(imports, `<ww-toaster style="margin-bottom: 4px" data-testid="list" />`)
    const settle = async () => (draw(), await wait(5), draw())
    await settle()
    toast({ title: "Saved", duration: Infinity })
    toast({ title: "Elsewhere", position: "top-center", duration: Infinity })
    await settle()
    const lists = [...document.querySelectorAll<HTMLElement>('[data-slot="toast-viewport"]')]
    expect(lists).toHaveLength(2)
    for (const list of lists) expect([list.style.marginBottom, list.dataset.testid]).toEqual(["4px", "list"])
    expect($(host, "ww-toaster").hasAttribute("data-testid")).toBe(false)
  })

  test("the action, a template, closes the toast after the app's own handler", async () => {
    const undone: string[] = []
    const { host, draw } = show(imports, `<ww-toaster /><ng-template #undo><button wwButton wwToastAction altText="Undo from History" (click)="undone.push('undone')">Undo</button></ng-template><button id="delete" (click)="toast({ title: 'Deleted', duration: 100000, action: undo })">Delete</button>`, { toast, undone })
    draw()
    $(host, "#delete").click()
    draw()
    const action = $(host, '[data-slot="toast-action"]')
    expect([action.dataset["size"], action.dataset["variant"]]).toEqual(["sm", "secondary"])
    await wait(5)
    action.click()
    expect(undone).toEqual(["undone"])
    draw()
    expect(toasts()).toHaveLength(0)
  })
})

describe("a toast in the Toaster", () => {
  test("closes after its duration, and waits while the pointer is over the toasts", () => {
    vi.useFakeTimers()
    const { state, draw } = show(imports, `<ww-toaster><ww-toast title="Saved" [(open)]="open" duration="1000" /></ww-toaster>`, { open: true })
    vi.advanceTimersByTime(400)
    viewport().dispatchEvent(pointer("pointerenter"))
    draw()
    vi.advanceTimersByTime(2000)
    expect(state.open).toBe(true)
    viewport().dispatchEvent(pointer("pointerleave"))
    draw()
    vi.advanceTimersByTime(500)
    expect(state.open).toBe(true)
    vi.advanceTimersByTime(200)
    expect(state.open).toBe(false)
  })

  test("Escape closes the focused toast, focus stays with the list, and the close button closes it too", async () => {
    const { host, draw } = show(imports, `<ww-toaster><ww-toast title="A" [duration]="1e6" /><ww-toast title="B" [duration]="1e6" (exit)="left.push('B')" /></ww-toaster>`, { left: [] as string[] })
    const [a, b] = toasts()
    a.focus()
    key(a, "Escape")
    draw()
    expect(titles()).toEqual(["B"])
    expect(document.activeElement).toBe(viewport())
    $(b, '[data-slot="toast-close"]').click()
    draw()
    draw()
    expect(host.querySelector('[data-slot="toast"]')).toBeNull()
  })

  test("(exit) says it has left", () => {
    const left: string[] = []
    const { state, draw, fixture } = show(imports, `<ww-toaster><ww-toast title="A" [(open)]="open" (exit)="left.push('A')" /></ww-toaster>`, { open: true, left })
    state.open = false
    fixture.changeDetectorRef.markForCheck()
    draw()
    draw()
    expect(left).toEqual(["A"])
  })

  test("reads the toast out once, with the action's altText", async () => {
    show(imports, `<ww-toaster><ww-toast title="Deleted"><ng-template #action><button wwButton wwToastAction altText="Undo from History">Undo</button></ng-template></ww-toast></ww-toaster>`)
    await wait(50)
    expect(document.querySelector('[role="status"]')?.textContent).toBe("Notifications DeletedUndo from History")
  })

  test("F8 moves focus to the toasts", () => {
    show(imports, `<ww-toaster><ww-toast title="A" /></ww-toaster>`)
    key(document.body, "F8")
    expect(document.activeElement).toBe(viewport())
  })

  test("a swipe toward its edge closes it; a short one springs back", () => {
    const { state, draw } = show(imports, `<ww-toaster [stack]="false"><ww-toast title="A" [(open)]="open" /></ww-toaster>`, { open: true })
    const [a] = toasts()
    const swipe = (to: number) => {
      a.dispatchEvent(pointer("pointerdown", { clientX: 0 }))
      a.dispatchEvent(pointer("pointermove", { clientX: to }))
      const { translate } = a.style
      a.dispatchEvent(pointer("pointerup", { clientX: to }))
      draw()
      return translate
    }
    expect(swipe(-80)).toBe("")
    expect(swipe(20)).toBe("20px 0px")
    expect([state.open, a.dataset["swipe"]]).toEqual([true, "cancel"])
    swipe(60)
    expect(state.open).toBe(false)
  })

  test("a press on a toast does not close an open dialog", async () => {
    const { state } = show(imports, `<ng-container wwDialog [(open)]="open"><ww-dialog-content *wwPortal><h2 wwDialogTitle>Edit</h2></ww-dialog-content></ng-container><ww-toaster><ww-toast title="A" /></ww-toaster>`, { open: true })
    await wait(10)
    toasts()[0].dispatchEvent(pointer("pointerdown"))
    expect(state.open).toBe(true)
  })
})

// A browser shows no focus ring for the focus a press leaves behind, and jsdom cannot tell the two apart.
function focusFromAPress() {
  const matches = Element.prototype.matches
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
    return selector === ":focus-visible" ? false : matches.call(this, selector)
  })
}

describe("what holds a toast", () => {
  afterEach(() => vi.restoreAllMocks())

  function stage() {
    vi.useFakeTimers()
    const { draw } = show(imports, `<ww-toaster />`)
    draw()
    return {
      draw,
      showToast: () => {
        toast({ title: "Saved", duration: 1000 })
        draw()
      },
      pass: () => {
        vi.advanceTimersByTime(1100)
        draw()
      },
    }
  }

  test("the next toast leaves after Dismiss was pressed with the pointer on the toast", () => {
    const { draw, showToast, pass } = stage()
    showToast()
    const close = $(document.body, '[data-slot="toast-close"]')
    focusFromAPress()
    viewport().dispatchEvent(pointer("pointerenter"))
    close.focus()
    close.click()
    draw()
    viewport().dispatchEvent(pointer("pointerleave"))
    draw()
    showToast()
    pass()
    expect(toasts()).toHaveLength(0)
  })

  test("focus left by a press does not hold a toast, keyboard focus does", () => {
    const { draw, showToast, pass } = stage()
    showToast()
    $(document.body, '[data-slot="toast"]').focus()
    draw()
    pass()
    expect(toasts()).toHaveLength(1)
    ;(document.activeElement as HTMLElement).blur()
    focusFromAPress()
    draw()
    $(document.body, '[data-slot="toast"]').focus()
    draw()
    pass()
    expect(toasts()).toHaveLength(0)
  })

  test("a lost window focus holds a top page, not a framed one", () => {
    const { draw, showToast, pass } = stage()
    showToast()
    window.dispatchEvent(new Event("blur"))
    draw()
    pass()
    expect(toasts()).toHaveLength(1)
    window.dispatchEvent(new Event("focus"))
    draw()
    vi.spyOn(window, "parent", "get").mockReturnValue({} as Window)
    window.dispatchEvent(new Event("blur"))
    draw()
    pass()
    expect(toasts()).toHaveLength(0)
  })
})
