// Which `dir` Tabs, ToggleGroup and RadioGroup write. jsdom has no layout, so what inheriting looks and behaves like is checked in
// Chromium: .claude/skills/verify/playground/examples/inherited-direction.mjs.
import { describe, expect, test } from "vitest"

import { sv, svelteHtml, ui } from "./helpers/parity"

const imports = [
  ui("radio-group", "RadioGroup", "RadioGroupItem"),
  ui("tabs", "Tabs", "TabsList", "TabsTrigger"),
  ui("toggle-group", "ToggleGroup", "ToggleGroupItem"),
]

const radio = (attrs: string) => `<RadioGroup aria-label="Choice" ${attrs}><RadioGroupItem value="a" label="A" /></RadioGroup>`
const tabs = (attrs: string) =>
  `<Tabs defaultValue="a" ${attrs}><TabsList aria-label="Sections"><TabsTrigger value="a">A</TabsTrigger></TabsList></Tabs>`
const group = (attrs: string) =>
  `<ToggleGroup type="single" aria-label="Alignment" ${attrs}><ToggleGroupItem value="a">A</ToggleGroupItem></ToggleGroup>`

const written = async (markup: string) =>
  [...(await svelteHtml(sv(imports, markup))).matchAll(/ dir="(\w*)"/g)].map(
    (match) => match[1],
  )

describe.each([
  ["RadioGroup", radio],
  ["Tabs", tabs],
  ["ToggleGroup", group],
])("%s direction", (_name, render) => {
  test("writes no dir when none is given, so it inherits", async () => {
    expect(await written(render(""))).toEqual([])
  })

  test("writes the dir prop on its root", async () => {
    expect(await written(render(`dir="rtl"`))).toEqual(["rtl"])
    expect(await written(render(`dir="ltr"`))).toEqual(["ltr"])
  })
})
