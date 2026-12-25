// The searches of apps/docs/test/search-folding.json against the Svelte adapters.
import { flushSync } from "svelte"
import { afterEach, describe, expect, test } from "vitest"

import data from "../../../apps/docs/test/search-folding.json"
import { mountSvelte, sv, ui } from "./helpers/parity"

Element.prototype.scrollIntoView ||= () => {}

let destroy: () => void
afterEach(() => {
  destroy()
  document.body.innerHTML = ""
})

async function draw(imports: string, markup: string) {
  const mounted = await mountSvelte(sv([imports, `import data from "../../../../apps/docs/test/search-folding.json"`], markup))
  destroy = mounted.destroy
  flushSync()
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 20))
async function search(selector: string, text: string) {
  const field = document.querySelector<HTMLInputElement>(selector)!
  field.value = text
  field.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
}
const all = (selector: string) => [...document.querySelectorAll(selector)]

describe("search ignores case and Latin accents", () => {
  test("Command", async () => {
    await draw(ui("command", "Command", "CommandItem"), `<Command label="Places">{#each data.command.items as item (item.value)}<CommandItem value={item.value} keywords={item.keywords}>{item.label}</CommandItem>{/each}</Command>`)
    for (const [query, found] of data.command.cases as [string, string[]][]) {
      await search('[data-slot="command-input"]', query)
      expect(all('[role="option"]').map((option) => option.textContent?.trim()), query).toEqual(found)
    }
  })

  test("PhoneInput", async () => {
    await draw(ui("phone-input", "PhoneInput"), `<PhoneInput />`)
    document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
    flushSync()
    await tick()
    for (const [query, found] of data.phone.cases as [string, string[]][]) {
      await search('[data-slot="phone-input-search-input"]', query)
      expect(all('[data-slot="phone-input-option"] .truncate').map((name) => name.textContent?.trim()), query).toEqual(found)
    }
  })

  test("EmojiPicker", async () => {
    await draw(ui("emoji-picker", "EmojiPicker"), `<EmojiPicker categories={data.emoji.categories} />`)
    for (const [query, found] of data.emoji.cases as [string, string[]][]) {
      await search('input[type="search"]', query)
      expect(all('[data-slot="emoji-picker-item"]').map((item) => item.getAttribute("aria-label")), query).toEqual(found)
    }
  })
})
