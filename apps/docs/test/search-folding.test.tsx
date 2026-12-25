// @vitest-environment jsdom
// Search in Command, PhoneInput and EmojiPicker ignores letter case and Latin accents and reads đ as d, as Combobox
// does. Marks of other scripts still count. The same data runs in Vue, Svelte and Angular.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import data from "./search-folding.json"
import { Command, CommandItem } from "@/registry/werewolf/ui/command"
import { EmojiPicker } from "@/registry/werewolf/ui/emoji-picker"
import { PhoneInput } from "@/registry/werewolf/ui/phone-input"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

async function search(selector: string, text: string) {
  const field = document.querySelector<HTMLInputElement>(selector)!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, text)
    field.dispatchEvent(new Event("input", { bubbles: true }))
  })
}
const all = (selector: string) => [...document.querySelectorAll(selector)]

describe("search ignores case and Latin accents", () => {
  test("Command", async () => {
    await act(async () =>
      root.render(
        <Command label="Places">
          {data.command.items.map(({ value, label, keywords }) => (
            <CommandItem key={value} value={value} keywords={keywords}>
              {label}
            </CommandItem>
          ))}
        </Command>,
      ),
    )
    for (const [query, found] of data.command.cases as [string, string[]][]) {
      await search('[data-slot="command-input"]', query)
      expect(all('[role="option"]').map(option => option.textContent), query).toEqual(found)
    }
  })

  test("PhoneInput", async () => {
    await act(async () => root.render(<PhoneInput aria-label="Phone" />))
    await act(async () => document.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click())
    for (const [query, found] of data.phone.cases as [string, string[]][]) {
      await search('[data-slot="phone-input-search-input"]', query)
      expect(all('[data-slot="phone-input-option"] .truncate').map(name => name.textContent), query).toEqual(found)
    }
  })

  test("EmojiPicker", async () => {
    await act(async () => root.render(<EmojiPicker categories={data.emoji.categories} />))
    for (const [query, found] of data.emoji.cases as [string, string[]][]) {
      await search('input[type="search"]', query)
      expect(all('[data-slot="emoji-picker-item"]').map(item => item.getAttribute("aria-label")), query).toEqual(found)
    }
  })
})
