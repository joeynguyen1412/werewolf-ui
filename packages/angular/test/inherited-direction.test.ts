// Which `dir` Tabs and ToggleGroup write. jsdom has no layout, so what inheriting looks and behaves like was checked in
// a browser by hand: Angular has no scene in the playground.
import { describe, expect, test } from "vitest"

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/registry/werewolf/angular/ui/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/angular/ui/toggle-group"
import { angularHtml, ng } from "./helpers/parity"

const tabs = (attrs: string) =>
  ng(
    [Tabs, TabsList, TabsTrigger],
    `<div wwTabs value="a" ${attrs}><div wwTabsList aria-label="Sections"><button wwTabsTrigger value="a">A</button></div></div>`,
  )
const group = (attrs: string) =>
  ng(
    [ToggleGroup, ToggleGroupItem],
    `<div wwToggleGroup type="single" aria-label="Alignment" ${attrs}><button wwToggleGroupItem value="a">A</button></div>`,
  )

const written = async (source: ReturnType<typeof ng>) =>
  [...(await angularHtml(source)).matchAll(/ dir="(\w*)"/g)].map(
    (match) => match[1],
  )

describe.each([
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
