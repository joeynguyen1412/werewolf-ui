import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Combobox as RCombobox, ComboboxGroup as RGroup, ComboboxItem as RItem } from "@/registry/werewolf/ui/combobox"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = ui("combobox", "Combobox", "ComboboxGroup", "ComboboxItem")
const items = `<ComboboxItem value="vn">Vietnam</ComboboxItem><ComboboxGroup heading="Europe"><ComboboxItem value="de">Germany</ComboboxItem><ComboboxItem value="fr" disabled>France</ComboboxItem></ComboboxGroup>`
// On the server the field shows a picked option's words only from textValue, which the browser reads from the content.
const itemsWithText = `<ComboboxItem value="vn">Vietnam</ComboboxItem><ComboboxGroup heading="Europe"><ComboboxItem value="de" textValue="Germany">Germany</ComboboxItem><ComboboxItem value="fr" disabled>France</ComboboxItem></ComboboxGroup>`
const reactItems = [
  <RItem key="vn" value="vn">Vietnam</RItem>,
  <RGroup key="eu" heading="Europe">
    <RItem value="de">Germany</RItem>
    <RItem value="fr" disabled>France</RItem>
  </RGroup>,
]
const IGNORE = /^(?:dir|aria-controls|aria-activedescendant|data-state|style|data-side|data-align|data-dismissable-layer|id|tabindex|data-starting-style)$/

function type(input: HTMLInputElement, text: string) {
  input.value = text
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
}
function key(input: HTMLInputElement, name: string) {
  input.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
  flushSync()
}

describe("Combobox", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`closed, ${size}, a picked value, a form name`, async () => {
      await expectParity(
        <RCombobox size={size} defaultValue="de" emptyText="No country" name="country" aria-label="Country">{reactItems}</RCombobox>,
        sv(imports, `<Combobox size="${size}" defaultValue="de" emptyText="No country" name="country" aria-label="Country">${itemsWithText}</Combobox>`),
        { ignore: IGNORE },
      )
    })

  test("in the browser, the field shows the picked option's own words", async () => {
    const { host, destroy } = await mountSvelte(sv(imports, `<Combobox defaultValue="de" emptyText="No country">${items}</Combobox>`))
    expect(host.querySelector<HTMLInputElement>('input[role="combobox"]')!.value).toBe("Germany")
    destroy()
  })

  test("invalid and disabled", async () => {
    await expectParity(<RCombobox invalid disabled emptyText="None">{reactItems}</RCombobox>, sv(imports, `<Combobox invalid disabled emptyText="None">${items}</Combobox>`), {
      ignore: IGNORE,
    })
  })

  test("open: groups, the check on the picked option", async () => {
    await expectClientParity(
      <RCombobox defaultOpen defaultValue="vn" emptyText="None">{reactItems}</RCombobox>,
      sv(imports, `<Combobox defaultOpen defaultValue="vn" emptyText="None">${items}</Combobox>`),
      { ignore: IGNORE },
    )
  })

  test("typing filters, arrows skip a disabled option, Enter picks", async () => {
    const values: string[] = []
    const { host, destroy } = await mountSvelte(sv(imports, `<Combobox emptyText="None" onValueChange={(v) => p.values.push(v)}>${items}</Combobox>`, `let p = $props()`), { values })
    const input = host.querySelector<HTMLInputElement>('input[role="combobox"]')!
    type(input, "an")
    for (let i = 0; i < 50 && !document.querySelector('[data-slot="combobox-item"]'); i++) await new Promise((r) => setTimeout(r, 10))
    const visible = () => [...document.querySelectorAll('[data-slot="combobox-item"]')].map((li) => li.textContent?.trim())
    expect(visible()).toEqual(["Germany", "France"])
    expect(document.querySelector("[data-highlighted]")?.textContent?.trim()).toBe("Germany")
    key(input, "ArrowDown")
    expect(document.querySelector("[data-highlighted]")?.textContent?.trim()).toBe("Germany")
    key(input, "Enter")
    expect(values).toEqual(["de"])
    expect(input.value).toBe("Germany")
    expect(input.getAttribute("aria-expanded")).toBe("false")
    type(input, "zz")
    for (let i = 0; i < 50 && !document.querySelector('[data-slot="combobox-empty"]'); i++) await new Promise((r) => setTimeout(r, 10))
    expect(document.querySelector('[data-slot="combobox-empty"]')?.textContent).toBe("None")
    key(input, "Escape")
    expect(input.getAttribute("aria-expanded")).toBe("false")
    expect(input.value).toBe("Germany")
    destroy()
    document.body.innerHTML = ""
  })

  test("the app's focus and mouse handlers still run, and focus an app moves away is not taken back", async () => {
    const calls: string[] = []
    const elsewhere = document.body.appendChild(document.createElement("button"))
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<Combobox defaultValue="de" emptyText="None" onmousedown={() => p.calls.push("down")} onmouseup={() => p.calls.push("up")} onblur={() => p.calls.push("blur")} onfocus={() => { p.calls.push("focus"); p.elsewhere.focus() }}>${items}</Combobox>`,
        `let p = $props()`,
      ),
      { calls, elsewhere },
    )
    const input = host.querySelector<HTMLInputElement>('input[role="combobox"]')!
    for (const type of ["mousedown", "mouseup"]) input.dispatchEvent(new MouseEvent(type, { bubbles: true }))
    input.focus()
    expect(calls).toEqual(["down", "up", "focus", "blur"])
    expect(document.activeElement).toBe(elsewhere)
    destroy()
    document.body.innerHTML = ""
  })

  test("the Enter that ends a composition after compositionend, as Safari sends it, picks nothing", async () => {
    const values: string[] = []
    const { host, destroy } = await mountSvelte(sv(imports, `<Combobox emptyText="None" onValueChange={(v) => p.values.push(v)}>${items}</Combobox>`, `let p = $props()`), { values })
    const input = host.querySelector<HTMLInputElement>('input[role="combobox"]')!
    type(input, "ger")
    input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "ger" }))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))
    flushSync()
    expect(values).toEqual([])
    key(input, "Enter")
    expect(values).toEqual(["de"])
    destroy()
    document.body.innerHTML = ""
  })
})
