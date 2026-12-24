import { expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const press = (element: HTMLElement) => {
  // jsdom has no PointerEvent; a MouseEvent with pointerType stands in for it. The list picks on pointerup.
  for (const type of ["pointerdown", "pointerup"]) element.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true }), { pointerType: "mouse" }))
}
const settle = async () => {
  flushSync()
  await tick()
  await new Promise((resolve) => setTimeout(resolve, 20))
}

test("a pick fires input and change on the form, with the new value already in it", async () => {
  const seen: string[] = []
  const { host, destroy } = await mountSvelte(
    sv(
      [ui("checkbox", "Checkbox"), ui("switch", "Switch"), ui("radio-group", "RadioGroup", "RadioGroupItem"), ui("rating", "Rating")],
      `<form onchange={heard} oninput={heard}>
  <Checkbox name="cb" aria-label="cb" /><Switch name="sw" aria-label="sw" />
  <RadioGroup name="rg" aria-label="rg"><RadioGroupItem value="a" aria-label="a" /><RadioGroupItem value="b" aria-label="b" /></RadioGroup>
  <Rating name="ra" aria-label="ra" />
</form>`,
      `let { heard } = $props()`,
    ),
    {
      heard: (event: Event) => {
        const field = event.target as HTMLInputElement
        seen.push(`${event.type} ${field.name}=${new FormData(field.form!).get(field.name)}`)
      },
    },
  )
  for (const selector of ['[role="checkbox"]', '[role="switch"]', '[data-slot="radio-group-item"][value="b"]', '[data-slot="rating-option"][value="3"]']) {
    host.querySelector<HTMLElement>(selector)!.click()
    await settle()
  }
  expect(seen).toEqual(["cb=on", "sw=on", "rg=b", "ra=3"].flatMap((entry) => [`input ${entry}`, `change ${entry}`]))
  destroy()
})

const select = (props: string, options: string) =>
  sv(
    ui("select", "Select", "SelectTrigger", "SelectValue", "SelectContent", "SelectItem"),
    `<form onchange={(event) => (heard = new FormData(event.currentTarget).get("s"))}>
  <Select ${props} name="s"><SelectTrigger aria-label="Fruit"><SelectValue placeholder="None" /></SelectTrigger><SelectContent>${options}</SelectContent></Select>
  <button type="reset">Reset</button>
</form>
<output>{heard}</output><button id="clear" onclick={() => (value = undefined)}>Clear</button><button id="vi" onclick={() => (words = ["Một", "Hai"])}>vi</button>`,
    `let heard = $state<unknown>("")
let value = $state<string | undefined>("1")
let words = $state(["One", "Two"])`,
  )
const two = `<SelectItem value="1">{words[0]}</SelectItem><SelectItem value="2">{words[1]}</SelectItem>`
const shown = (host: HTMLElement) => host.querySelector('[data-slot="select-value"]')!.textContent
const submitted = (host: HTMLElement) => new FormData(host.querySelector("form")!).get("s")

test("Select tells the form about a pick, resets with it and clears with its value", async () => {
  const { host, destroy } = await mountSvelte(select("open bind:value", two))
  await settle()
  press([...document.querySelectorAll<HTMLElement>('[data-slot="select-item"]')].find((item) => item.textContent?.trim() === "Two")!)
  await settle()
  expect(host.querySelector("output")!.textContent).toBe("2")
  host.querySelector<HTMLElement>('[type="reset"]')!.click()
  await settle()
  expect([shown(host), submitted(host)]).toEqual(["One", "1"])
  host.querySelector<HTMLElement>("#clear")!.click()
  await settle()
  expect([shown(host), submitted(host)]).toEqual(["None", ""])
  destroy()
})

test("Select shows the new words of the picked option", async () => {
  const { host, destroy } = await mountSvelte(select("bind:value", two))
  await settle()
  expect(shown(host)).toBe("One")
  host.querySelector<HTMLElement>("#vi")!.click()
  await settle()
  expect(shown(host)).toBe("Một")
  destroy()
})

test.each([
  ["the arrow keys", "ArrowDown"],
  ["typing its words", "t"],
])("%s reach an option of an open Select, and Enter picks it", async (_, key) => {
  const { host, destroy } = await mountSvelte(select("open bind:value", two))
  await settle()
  const trigger = document.querySelector<HTMLElement>('[data-slot="select-trigger"]')!
  const highlighted = () => document.querySelector("[data-slot=select-item][data-highlighted]")?.textContent?.trim()
  expect(highlighted()).toBe("One")
  trigger.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
  await settle()
  expect(highlighted()).toBe("Two")
  trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
  await settle()
  expect(submitted(host)).toBe("2")
  destroy()
})
