import { expect, test } from "vitest"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/angular/ui/accordion"
import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/angular/ui/radio-group"
import { Rating } from "@/registry/werewolf/angular/ui/rating"
import { Switch } from "@/registry/werewolf/angular/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/angular/ui/toggle-group"
import { Toggle } from "@/registry/werewolf/angular/ui/toggle"
import { $, change, show } from "./helpers/act"

const click = (selector: string) => (host: HTMLElement) => $(host, selector).click()
const on = (host: HTMLElement) => host.querySelectorAll('[aria-checked="true"], [aria-pressed="true"], [aria-selected="true"], [data-state="open"]').length

const cases: [string, unknown[], string, (host: HTMLElement) => void, (host: HTMLElement) => unknown, unknown][] = [
  ["RadioGroup", [RadioGroup, RadioGroupItem], '<ww-radio-group [(value)]="value" aria-label="x"><ww-radio-group-item value="a" aria-label="a" /></ww-radio-group>', click("[role=radio]"), on, 0],
  ["ToggleGroup", [ToggleGroup, ToggleGroupItem], '<div wwToggleGroup type="single" [(value)]="value" aria-label="x"><button wwToggleGroupItem value="a">a</button></div>', click("[role=radio]"), on, 0],
  ["Rating", [Rating], '<ww-rating [(value)]="value" aria-label="x" />', click("[role=radio]"), on, 0],
  ["Checkbox", [Checkbox], '<ww-checkbox [(checked)]="value" aria-label="x" />', click("button"), on, 0],
  ["Switch", [Switch], '<ww-switch [(checked)]="value" aria-label="x" />', click("button"), on, 0],
  ["Toggle", [Toggle], '<button wwToggle [(pressed)]="value">x</button>', click("button"), on, 0],
  ["Accordion", [Accordion, AccordionContent, AccordionItem, AccordionTrigger], '<div wwAccordion type="single" [(value)]="value"><div wwAccordionItem value="a"><ww-accordion-trigger>a</ww-accordion-trigger><ww-accordion-content>a</ww-accordion-content></div></div>', click("button"), (host) => $(host, "button").getAttribute("aria-expanded"), "false"],
]

test.each(cases)("%s is empty again when the app sets its value back to undefined", (_, imports, markup, pick, read, empty) => {
  const { host, state, fixture, draw } = show(imports, markup, { value: undefined as unknown })
  pick(host)
  draw()
  expect(state.value).toBeTruthy()
  expect(read(host)).not.toEqual(empty)
  change(fixture, { value: undefined })
  expect(state.value).toBeUndefined()
  expect(read(host)).toEqual(empty)
})
