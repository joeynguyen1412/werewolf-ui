// PhoneInput's country list inside a Svelte Dialog, Sheet or AlertDialog: in the browser's top layer, so the layer's edges
// do not clip it. The Chromium check is .claude/skills/verify/playground/examples/phone-input-dialog.mjs.
import { flushSync } from "svelte"
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest"

import { mountSvelte, sv, ui } from "./helpers/parity"

const tick = () => new Promise((resolve) => setTimeout(resolve, 30))

// jsdom has no popovers. Chromium shows where the list is drawn.
const shown: Element[] = []
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
  HTMLElement.prototype.showPopover = function (this: HTMLElement) { shown.push(this) }
})
afterAll(() => {
  delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover
})

let destroy: () => void
afterEach(() => {
  destroy()
  document.body.innerHTML = ""
})

const openList = async () => {
  flushSync()
  await tick()
  document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
  flushSync()
  await tick()
  return document.querySelector<HTMLElement>('[data-slot="phone-input-content"][data-state="open"]')!
}

describe("the country list in a layer", () => {
  for (const name of ["Dialog", "Sheet", "AlertDialog"]) {
    const folder = name === "AlertDialog" ? "alert-dialog" : name.toLowerCase()
    test(`${name}: it is inside, as a popover in the top layer`, async () => {
      destroy = (
        await mountSvelte(
          sv(
            [ui(folder, name, `${name}Content`, `${name}Title`), ui("phone-input", "PhoneInput")],
            `<${name} open={true}><${name}Content aria-describedby={undefined}><${name}Title>First</${name}Title><PhoneInput /></${name}Content></${name}>`,
          ),
        )
      ).destroy
      const list = await openList()
      expect(document.querySelector('[role="dialog"], [role="alertdialog"]')!.contains(list)).toBe(true)
      expect([list.getAttribute("popover"), shown.at(-1) === list]).toEqual(["manual", true])
    })
  }
})

test("outside a layer the list is on the page, as before", async () => {
  destroy = (await mountSvelte(sv([ui("phone-input", "PhoneInput")], "<PhoneInput />"))).destroy
  const list = await openList()
  expect([list.parentElement, list.getAttribute("popover")]).toEqual([document.body, null])
})
