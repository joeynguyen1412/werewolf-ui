// Which `dir` Tabs, ToggleGroup and RadioGroup write. jsdom has no layout, so what inheriting looks and behaves like is checked in
// Chromium: .claude/skills/verify/playground/examples/inherited-direction.mjs.
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/vue/ui/radio-group"
import { describe, expect, test } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { ConfigProvider } from "reka-ui"

import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/vue/ui/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/vue/ui/toggle-group"

type Dir = "ltr" | "rtl"

const radio = (dir?: Dir) => h(RadioGroup, { "aria-label": "Choice", dir }, () => h(RadioGroupItem, { value: "a", label: "A" }))
const tabs = (dir?: Dir) =>
  h(Tabs, { defaultValue: "a", dir }, () =>
    h(TabsList, { "aria-label": "Sections" }, () =>
      h(TabsTrigger, { value: "a" }, () => "A"),
    ),
  )
const group = (dir?: Dir) =>
  h(ToggleGroup, { type: "single", "aria-label": "Alignment", dir }, () =>
    h(ToggleGroupItem, { value: "a" }, () => "A"),
  )

/** The `dir` attributes in the server's HTML, which is what the first paint lays out. */
async function written(render: () => ReturnType<typeof h>) {
  const html = await renderToString(createSSRApp({ render }))
  return [...html.matchAll(/ dir="(\w*)"/g)].map((match) => match[1])
}

describe.each([
  ["RadioGroup", radio],
  ["Tabs", tabs],
  ["ToggleGroup", group],
])("%s direction", (_name, render) => {
  test("writes no dir when none is given, so it inherits", async () => {
    expect(await written(() => render())).toEqual([])
  })

  test("writes the dir prop on its root", async () => {
    expect(await written(() => render("rtl"))).toEqual(["rtl"])
    expect(await written(() => render("ltr"))).toEqual(["ltr"])
  })

  test("takes rtl from a ConfigProvider, and the prop wins over it", async () => {
    expect(
      await written(() => h(ConfigProvider, { dir: "rtl" }, () => render())),
    ).toEqual(["rtl"])
    expect(
      await written(() =>
        h(ConfigProvider, { dir: "rtl" }, () => render("ltr")),
      ),
    ).toEqual(["ltr"])
  })
})
