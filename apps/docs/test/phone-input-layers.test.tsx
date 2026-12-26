// @vitest-environment jsdom
// PhoneInput's country list and the Dialog around or over it. The two use different layer code, which has to agree on who
// takes Escape. The Chromium check is .claude/skills/verify/playground/examples/phone-input-dialog.mjs.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { PhoneInput } from "@/registry/werewolf/ui/phone-input"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
} as const

function App({ layer = "Dialog", second = false }: { layer?: keyof typeof layers; second?: boolean }) {
  const [Root, Content, Title] = layers[layer] as typeof layers.Dialog
  return (
    <>
      <Root defaultOpen>
        <Content aria-describedby={undefined}>
          <Title>First</Title>
          <PhoneInput aria-label="Phone" />
        </Content>
      </Root>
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
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
})
beforeEach(() => {
  container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const render = (props: Parameters<typeof App>[0] = {}) => act(async () => root.render(<App {...props} />))
const trigger = () => document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!
const list = () => document.querySelector('[data-slot="phone-input-content"][data-state="open"]')
const dialogs = () => document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length
const openList = () => act(async () => { trigger().focus(); trigger().click() })
const escape = (init: KeyboardEventInit = {}) =>
  act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init })) })

describe("Escape with the country list open in a layer", () => {
  for (const layer of Object.keys(layers) as (keyof typeof layers)[])
    test(`${layer}: the first closes the list and focuses its trigger, the next closes the layer`, async () => {
      await render({ layer })
      await openList()
      expect(list()).not.toBeNull()
      await escape()
      expect([dialogs(), list()]).toEqual([1, null])
      expect(document.activeElement).toBe(trigger())
      await escape()
      expect(dialogs()).toBe(0)
    })

  test("an Escape the app took first is left alone", async () => {
    await render()
    // Registered before the list opens, because listeners run in the order they were added.
    const take = (event: KeyboardEvent) => event.preventDefault()
    window.addEventListener("keydown", take, true)
    await openList()
    await escape()
    window.removeEventListener("keydown", take, true)
    expect([dialogs(), list() !== null]).toEqual([1, true])
  })

  test("an input method's Escape closes neither", async () => {
    await render()
    await openList()
    await escape({ isComposing: true })
    expect([dialogs(), list() !== null]).toEqual([1, true])
  })

  test("a Dialog the app opened over the list takes Escape itself", async () => {
    await render()
    await openList()
    await render({ second: true })
    const second = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].at(-1)!
    expect(second.contains(document.activeElement)).toBe(true)
    await escape()
    expect(list()).not.toBeNull()
  })
})

test("outside a layer, an input method's Escape keeps the list and the next one closes it", async () => {
  await act(async () => root.render(<PhoneInput aria-label="Phone" />))
  await openList()
  await escape({ isComposing: true })
  expect(list()).not.toBeNull()
  // Safari marks the key this way instead.
  await escape({ keyCode: 229 })
  expect(list()).not.toBeNull()
  await escape()
  expect(list()).toBeNull()
})

describe("searching and picking in a layer", () => {
  // jsdom has no popovers. Chromium shows where the list is drawn; here the layer's focus trap is what counts.
  const shown: Element[] = []
  beforeAll(() => {
    HTMLElement.prototype.showPopover = function (this: HTMLElement) { shown.push(this) }
  })
  afterAll(() => {
    delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover
  })

  for (const layer of Object.keys(layers) as (keyof typeof layers)[])
    test(`${layer}: the list is inside, its search takes focus and a press picks`, async () => {
      await render({ layer })
      await openList()
      const content = list() as HTMLElement
      expect(document.querySelector('[role="dialog"], [role="alertdialog"]')!.contains(content)).toBe(true)
      expect([content.getAttribute("popover"), shown.at(-1) === content]).toEqual(["manual", true])
      expect(document.activeElement).toBe(content.querySelector('[role="combobox"]'))
      await act(async () => document.querySelector<HTMLElement>('[role="option"][id$="_VN"]')!.click())
      expect([trigger().textContent, dialogs()]).toEqual(["+84", 1])
    })

  test("outside a layer the list is on the page, as before", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" />))
    await openList()
    expect([list()!.parentElement, list()!.getAttribute("popover")]).toEqual([document.body, null])
  })
})
