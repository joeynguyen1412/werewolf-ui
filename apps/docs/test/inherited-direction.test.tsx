// Which `dir` Tabs, ToggleGroup and RadioGroup write. jsdom has no layout, so what inheriting looks and behaves like is checked in
// Chromium: .claude/skills/verify/playground/examples/inherited-direction.mjs.
import { createRequire } from "node:module"
import { pathToFileURL } from "node:url"
import type * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import { describe, expect, test } from "vitest"

import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/ui/toggle-group"

const radio = (dir?: "ltr" | "rtl") => <RadioGroup aria-label="Choice" dir={dir}><RadioGroupItem value="a" label="A" /></RadioGroup>
const tabs = (dir?: "ltr" | "rtl") => (
  <Tabs defaultValue="a" dir={dir}>
    <TabsList aria-label="Sections">
      <TabsTrigger value="a">A</TabsTrigger>
    </TabsList>
  </Tabs>
)
const group = (dir?: "ltr" | "rtl") => (
  <ToggleGroup type="single" aria-label="Alignment" dir={dir}>
    <ToggleGroupItem value="a">A</ToggleGroupItem>
  </ToggleGroup>
)

/** The `dir` attributes in the server's HTML, which is what the first paint lays out. */
const written = (node: React.ReactElement) =>
  [...renderToStaticMarkup(node).matchAll(/ dir="(\w*)"/g)].map(
    (match) => match[1],
  )

// The DirectionProvider of the copy a primitive reads, which is the one an app's provider has to be to reach it.
async function providerOf(primitive: string) {
  const own = createRequire(createRequire(import.meta.url).resolve(primitive))
  const entry = own.resolve("@radix-ui/react-direction").replace(/js$/, "mjs")
  return (await import(/* @vite-ignore */ pathToFileURL(entry).href))
    .DirectionProvider as React.FC<{ dir: "rtl"; children: React.ReactNode }>
}

describe.each([
  ["RadioGroup", radio, await providerOf("@radix-ui/react-radio-group")],
  ["Tabs", tabs, await providerOf("@radix-ui/react-tabs")],
  ["ToggleGroup", group, await providerOf("@radix-ui/react-toggle-group")],
])("%s direction", (_name, render, DirectionProvider) => {
  test("writes no dir when none is given, so it inherits", () => {
    expect(written(render())).toEqual([])
  })

  test("writes the dir prop on its root", () => {
    expect(written(render("rtl"))).toEqual(["rtl"])
    expect(written(render("ltr"))).toEqual(["ltr"])
  })

  test("takes rtl from a DirectionProvider, and the prop wins over it", () => {
    expect(
      written(<DirectionProvider dir="rtl">{render()}</DirectionProvider>),
    ).toEqual(["rtl"])
    expect(
      written(<DirectionProvider dir="rtl">{render("ltr")}</DirectionProvider>),
    ).toEqual(["ltr"])
  })
})

test("Tabs asChild keeps the app's element and writes no dir on it", () => {
  const html = renderToStaticMarkup(
    <Tabs defaultValue="a" asChild>
      <section>
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </section>
    </Tabs>,
  )
  expect(html).toMatch(/^<section [^>]*data-slot="tabs"/)
  expect(html).not.toContain(" dir=")
})

test("RadioGroup asChild keeps the direction on the supplied element", () => {
  const html = renderToStaticMarkup(
    <RadioGroup aria-label="Choice" asChild>
      <section dir="rtl">
        <RadioGroupItem value="a" label="A" />
      </section>
    </RadioGroup>,
  )
  expect(html).toMatch(/^<section [^>]*dir="rtl"/)
})
