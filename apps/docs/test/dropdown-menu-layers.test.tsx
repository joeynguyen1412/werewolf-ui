// @vitest-environment jsdom
// DropdownMenu and the Dialog around or over it. The two use different layer code, which has to agree on who takes
// Escape and on what <body> holds afterwards.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/ui/alert-dialog"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/registry/werewolf/ui/context-menu"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/werewolf/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"
import { Tooltip } from "@/registry/werewolf/ui/tooltip"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
} as const

function Menu({ context = false, modal = true }: { context?: boolean; modal?: boolean }) {
  return context ? (
    <ContextMenu modal={modal}>
      <ContextMenuTrigger aria-label="Area">Area</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>One</ContextMenuItem>
        <ContextMenuItem>Two</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ) : (
    <DropdownMenu modal={modal}>
      <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>One</DropdownMenuItem>
        <DropdownMenuItem>Two</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type Scene = { layer?: keyof typeof layers | null; second?: boolean; menu?: boolean; context?: boolean; modal?: boolean; onOpenChange?: (open: boolean) => void }

function App({ layer = "Dialog", second = false, menu = true, context, modal, onOpenChange }: Scene) {
  const [Root, Content, Title] = layers[layer ?? "Dialog"] as typeof layers.Dialog
  return (
    <>
      {layer ? (
        <Root defaultOpen onOpenChange={onOpenChange}>
          <Content aria-describedby={undefined}>
            <Title>First</Title>
            {menu && <Menu context={context} modal={modal} />}
          </Content>
        </Root>
      ) : (
        menu && <Menu context={context} modal={modal} />
      )}
      <Dialog open={second}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Second</DialogTitle>
        </DialogContent>
      </Dialog>
    </>
  )
}

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const render = (scene: Scene = {}) => act(async () => root.render(<App {...scene} />))
const menu = () => document.querySelector('[role="menu"]')
const dialogs = () => document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length
const press = (key: string) =>
  act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })))
const open = (context = false) =>
  act(async () => {
    const trigger = document.querySelector<HTMLElement>(context ? '[data-slot="context-menu-trigger"]' : '[data-slot="dropdown-menu-trigger"]')!
    trigger.focus()
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: context ? "ContextMenu" : "Enter", bubbles: true, cancelable: true }))
  })

describe("a menu inside a layer", () => {
  for (const layer of ["Dialog", "Sheet", "AlertDialog"] as const) {
    for (const context of [false, true]) {
      test(`the first Escape closes the ${context ? "ContextMenu" : "DropdownMenu"} and the next one the ${layer}`, async () => {
        await render({ layer, context })
        await open(context)
        await press("Escape")
        expect(menu()).toBeNull()
        expect(dialogs()).toBe(1)
        expect(document.activeElement?.textContent).toBe(context ? "Area" : "Menu")
        await press("Escape")
        expect(dialogs()).toBe(0)
        expect(document.body.style.pointerEvents).toBe("")
      })
    }
  }

  test("an app that keeps the menu open on Escape keeps the Dialog too, and hears the key once", async () => {
    const keep = vi.fn((event: KeyboardEvent) => event.preventDefault())
    await act(async () =>
      root.render(
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>First</DialogTitle>
            <DropdownMenu>
              <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
              <DropdownMenuContent onEscapeKeyDown={keep}>
                <DropdownMenuItem>One</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </DialogContent>
        </Dialog>
      )
    )
    await open()
    await press("Escape")
    expect(keep).toHaveBeenCalledTimes(1)
    expect(menu()).not.toBeNull()
    expect(dialogs()).toBe(1)
  })

  test("a Tooltip on an item takes Escape before the menu", async () => {
    await act(async () =>
      root.render(
        <Dialog defaultOpen modal={false}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>First</DialogTitle>
            <DropdownMenu>
              <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
              <DropdownMenuContent>
                <Tooltip content="Hint">
                  <DropdownMenuItem>One</DropdownMenuItem>
                </Tooltip>
              </DropdownMenuContent>
            </DropdownMenu>
          </DialogContent>
        </Dialog>
      )
    )
    await open()
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
    await press("Escape")
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    expect(menu()).not.toBeNull()
    expect(dialogs()).toBe(1)
  })

  test("closing the Dialog and the menu in it together leaves the page clickable", async () => {
    await render()
    await open()
    await act(async () => root.render(null))
    expect(document.body.style.pointerEvents).toBe("")
  })
})

// A press where an inert Dialog lets it through to: the page. The Dialog listens a tick after it opens, and acts on
// the click that follows.
const press_outside = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
    for (const type of ["pointerdown", "pointerup", "click"]) document.body.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))
    await new Promise((resolve) => setTimeout(resolve, 10))
  })

describe("a press outside a modal menu in a layer", () => {
  for (const layer of ["Dialog", "Sheet", "AlertDialog"] as const) {
    for (const context of [false, true]) {
      test(`${layer}: closes only the ${context ? "ContextMenu" : "DropdownMenu"}`, async () => {
        const onOpenChange = vi.fn()
        await render({ layer, context, onOpenChange })
        await open(context)
        await press_outside()
        expect(menu()).toBeNull()
        expect(dialogs()).toBe(1)
        expect(onOpenChange).not.toHaveBeenCalled()
      })
    }
  }

  test("with the menu closed, a press outside closes the Dialog as before", async () => {
    await render()
    await press_outside()
    expect(dialogs()).toBe(0)
  })
})

describe("a non-modal menu in a layer", () => {
  for (const layer of ["Dialog", "Sheet", "AlertDialog"] as const) {
    for (const context of [false, true]) {
      test(`${layer}: the ${context ? "ContextMenu" : "DropdownMenu"} takes focus and the arrows move in it`, async () => {
        await render({ layer, context, modal: false })
        await open(context)
        if (context) await press("ArrowDown")
        expect(document.activeElement?.textContent).toBe("One")
        await press("ArrowDown")
        expect(document.activeElement?.textContent).toBe("Two")
        expect(menu()).not.toBeNull()
        await press("Tab")
        expect(menu()).toBeNull()
        expect(document.activeElement?.closest('[role="dialog"], [role="alertdialog"]')).not.toBeNull()
      })
    }
  }
})

describe("a Dialog opened over a menu", () => {
  test("it takes Escape before the menu", async () => {
    await render({ layer: null })
    await open()
    await render({ layer: null, second: true })
    const panel = document.querySelector<HTMLElement>('[role="dialog"]')!
    await act(async () => panel.focus())
    await press("Escape")
    expect(menu()).not.toBeNull()
  })

  test("the menu goes first, then the Dialog: the page is clickable", async () => {
    await render({ layer: null })
    await open()
    await render({ layer: null, second: true })
    await render({ layer: null, second: true, menu: false })
    await render({ layer: null, menu: false })
    expect(document.body.style.pointerEvents).toBe("")
  })

  test("both leave together: the page is clickable", async () => {
    await render({ layer: null })
    await open()
    await render({ layer: null, second: true })
    await act(async () => root.render(null))
    expect(document.body.style.pointerEvents).toBe("")
  })
})

// The browser moves focus at the mousedown that follows a press, after the menu has given it back to its trigger.
describe("a mouse press outside a menu on the page", () => {
  test.each([[true, "mouse", true], [true, "pen", true], [true, "touch", false], [false, "mouse", false]] as const)("modal %s, %s: brings no mousedown %s", async (modal, pointerType, prevented) => {
    await render({ layer: null, modal })
    await open()
    const event = Object.defineProperty(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }), "pointerType", { value: pointerType })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
      document.body.dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(prevented)
  })
})
