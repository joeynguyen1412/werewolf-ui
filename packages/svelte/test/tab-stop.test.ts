import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const radioGroup = (group: string, first = "") =>
  sv(ui("radio-group", "RadioGroup", "RadioGroupItem"), `<RadioGroup aria-label="Plan" ${group}>{#if shown}<RadioGroupItem value="a" aria-label="A" ${first} />{/if}<RadioGroupItem value="b" aria-label="B" /><RadioGroupItem value="c" aria-label="C" /></RadioGroup>`, `let { shown = true, disabled = false } = $props()`)
const toggleGroup = (group: string, first = "") =>
  sv(ui("toggle-group", "ToggleGroup", "ToggleGroupItem"), `<ToggleGroup type="single" aria-label="Align" ${group}><ToggleGroupItem value="a" ${first}>A</ToggleGroupItem><ToggleGroupItem value="b">B</ToggleGroupItem><ToggleGroupItem value="c">C</ToggleGroupItem></ToggleGroup>`)
const tabs = (group: string, first = "") =>
  sv(ui("tabs", "Tabs", "TabsList", "TabsTrigger"), `<Tabs ${group}><TabsList aria-label="Sections"><TabsTrigger value="a" ${first}>A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger><TabsTrigger value="c">C</TabsTrigger></TabsList></Tabs>`)

const ITEMS = '[data-slot="radio-group-item"], [data-slot="toggle-group-item"], [role="tab"]'
const items = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>(ITEMS)]
/** The items the Tab key stops at. */
const stops = (host: HTMLElement) =>
  items(host)
    .filter((item) => item.tabIndex === 0 && !item.disabled)
    .map((item) => item.value || item.dataset.value)

describe("one item takes the Tab key", () => {
  for (const [name, source] of [["RadioGroup", radioGroup], ["ToggleGroup", toggleGroup], ["Tabs", tabs]] as const)
    test.each([
      ["nothing is picked", source(""), "a"],
      ["the value is empty", source(`value=""`), "a"],
      ["the value names no item", source(`value="gone"`), "a"],
      ["an item is picked", source(`value="c"`), "c"],
      ["the first item is disabled", source("", "disabled"), "b"],
      ["the picked item is disabled", source(`value="a"`, "disabled"), "b"],
    ])(`${name}: %s`, async (_, markup, stop) => {
      const { host, destroy } = await mountSvelte(markup)
      expect(stops(host)).toEqual([stop])
      destroy()
    })

  test("RadioGroup hands it to the option that gets picked", async () => {
    const { host, destroy } = await mountSvelte(radioGroup(""))
    items(host)[1].click()
    flushSync()
    expect(stops(host)).toEqual(["b"])
    destroy()
  })
})
