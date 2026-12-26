// PhoneInput outside a layer: an Escape that ends an input method's composition does not close its country list.
import { afterEach, expect, test } from "vitest"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { PhoneInput } from "@/registry/werewolf/vue/ui/phone-input"

Element.prototype.scrollIntoView ||= () => {}

let wrapper: VueWrapper<any>
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ""
})

test("an input method's Escape keeps the list and the next one closes it", async () => {
  wrapper = mount(PhoneInput, { attachTo: document.body }) as VueWrapper<any>
  const list = () => document.querySelector('[data-slot="phone-input-content"][data-state="open"]')
  const escape = async (init: KeyboardEventInit = {}) => {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init }))
    await flushPromises()
  }
  document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
  await flushPromises()
  await escape({ isComposing: true })
  expect(list()).not.toBeNull()
  // Safari marks the key this way instead.
  await escape({ keyCode: 229 })
  expect(list()).not.toBeNull()
  await escape()
  expect(list()).toBeNull()
})
