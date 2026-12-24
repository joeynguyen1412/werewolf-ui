import { expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const click = (selector: string) => (host: HTMLElement) => host.querySelector<HTMLElement>(selector)!.click()
const type = (text: string) => (host: HTMLElement) => {
  const field = host.querySelector<HTMLInputElement>("input, textarea")!
  field.focus()
  field.value = text
  field.dispatchEvent(new Event("input", { bubbles: true }))
  field.blur()
}
const text = (host: HTMLElement) => host.querySelector<HTMLInputElement>("input, textarea")!.value
const on = (host: HTMLElement) => host.querySelectorAll('[aria-checked="true"], [aria-pressed="true"], [aria-selected="true"], [data-state="open"]').length

const cases: [string, string, string, (host: HTMLElement) => void, (host: HTMLElement) => unknown, unknown][] = [
  ["RadioGroup", ui("radio-group", "RadioGroup", "RadioGroupItem"), `<RadioGroup bind:value aria-label="x"><RadioGroupItem value="a" aria-label="a" /></RadioGroup>`, click("[role=radio]"), on, 0],
  ["ToggleGroup", ui("toggle-group", "ToggleGroup", "ToggleGroupItem"), `<ToggleGroup type="single" bind:value aria-label="x"><ToggleGroupItem value="a">a</ToggleGroupItem></ToggleGroup>`, click("[role=radio]"), on, 0],
  ["Rating", ui("rating", "Rating"), `<Rating bind:value aria-label="x" />`, click("[role=radio]"), on, 0],
  ["Checkbox", ui("checkbox", "Checkbox"), `<Checkbox bind:checked={value} aria-label="x" />`, click("button"), on, 0],
  ["Switch", ui("switch", "Switch"), `<Switch bind:checked={value} aria-label="x" />`, click("button"), on, 0],
  ["Toggle", ui("toggle", "Toggle"), `<Toggle bind:pressed={value}>x</Toggle>`, click("button"), on, 0],
  ["Accordion", ui("accordion", "Accordion", "AccordionItem", "AccordionTrigger", "AccordionContent"), `<Accordion type="single" bind:value><AccordionItem value="a"><AccordionTrigger>a</AccordionTrigger><AccordionContent>a</AccordionContent></AccordionItem></Accordion>`, click("button"), (host) => host.querySelector("button")!.getAttribute("aria-expanded"), "false"],
  ["Tree", ui("tree", "Tree", "TreeItem"), `<Tree bind:value aria-label="x"><TreeItem value="a" label="a" /></Tree>`, click("[role=treeitem]"), on, 0],
  ["NumberInput", ui("number-input", "NumberInput"), `<NumberInput bind:value aria-label="x" />`, type("7"), text, ""],
  ["PhoneInput", ui("phone-input", "PhoneInput"), `<PhoneInput bind:value aria-label="x" />`, type("912"), text, ""],
  ["OtpInput", ui("otp-input", "OtpInput"), `<OtpInput bind:value aria-label="x" />`, type("12"), text, ""],
  ["Composer", ui("composer", "Composer"), `<Composer bind:value label="x" />`, type("hi"), text, ""],
  [
    "Tokenizer",
    ui("tokenizer", "Tokenizer"),
    `<Tokenizer bind:value aria-label="x" />`,
    (host) => {
      type("a")(host)
      host.querySelector("input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    },
    (host) => host.querySelectorAll('[data-slot="token"]').length,
    0,
  ],
]

test.each(cases)("%s is empty again when the app sets its value back to undefined", async (_, imports, markup, pick, read, empty) => {
  const { host, destroy } = await mountSvelte(
    sv(imports, `<div id="part">${markup}</div><output>{value === undefined ? "none" : "some"}</output><button id="clear" onclick={() => (value = undefined)}>Clear</button>`, `let value = $state<any>()`),
  )
  const part = host.querySelector<HTMLElement>("#part")!
  pick(part)
  flushSync()
  expect(host.querySelector("output")!.textContent).toBe("some")
  expect(read(part)).not.toEqual(empty)
  click("#clear")(host)
  flushSync()
  expect(host.querySelector("output")!.textContent).toBe("none")
  expect(read(part)).toEqual(empty)
  destroy()
})
