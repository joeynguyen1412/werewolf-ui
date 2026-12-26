// PhoneInput outside a layer: an Escape that ends an input method's composition does not close its country list.
import { flushSync } from "svelte"
import { afterEach, expect, test } from "vitest"

import { mountSvelte, sv, ui } from "./helpers/parity"

Element.prototype.scrollIntoView ||= () => {}

let destroy: () => void
afterEach(() => {
  destroy()
  document.body.innerHTML = ""
})

test("an input method's Escape keeps the list and the next one closes it", async () => {
  destroy = (await mountSvelte(sv([ui("phone-input", "PhoneInput")], `<PhoneInput />`))).destroy
  flushSync()
  const list = () => document.querySelector('[data-slot="phone-input-content"][data-state="open"]')
  const tick = () => new Promise((resolve) => setTimeout(resolve, 20))
  const escape = async (init: KeyboardEventInit = {}) => {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init }))
    flushSync()
    await tick()
  }
  document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
  flushSync()
  await tick()
  await escape({ isComposing: true })
  expect(list()).not.toBeNull()
  // Safari marks the key this way instead.
  await escape({ keyCode: 229 })
  expect(list()).not.toBeNull()
  await escape()
  expect(list()).toBeNull()
})
