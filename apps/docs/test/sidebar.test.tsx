import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"
import { renderToStaticMarkup } from "react-dom/server"

import { components, componentHref, isActive, nav } from "@/lib/nav"
import { NavContent } from "@/app/sidebar"
import GettingStartedPage, { registryUrl } from "@/app/page"
import ComponentPage, { dynamicParams, generateStaticParams } from "@/app/components/[name]/page"
import {
  getAccessFallbackHTTPStatus,
  isHTTPAccessFallbackError,
  type HTTPAccessFallbackError,
} from "next/dist/client/components/http-access-fallback/http-access-fallback"
import { repoRoot } from "./helpers/tokens"

// Component pages read built token JSON. CI runs tests before build:tokens, so build it when missing.
beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/dark.json"))) await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as {
  items: { name: string; type: string }[]
}
const uiNames = registry.items.filter((i) => i.type === "registry:ui").map((i) => i.name)

describe("docs sidebar", () => {
  test("has the three groups in order", () => {
    expect(nav.map((g) => g.label)).toEqual(["Getting started", "Foundations", "Components"])
  })

  test("every registry:ui item has a sidebar link, and nothing else is listed", () => {
    expect(uiNames.length).toBeGreaterThan(0)
    const links = nav.find((g) => g.label === "Components")!.items.map((i) => i.href)
    expect(links).toEqual(uiNames.map(componentHref))
    const markup = renderToStaticMarkup(<NavContent pathname="/" />)
    for (const name of uiNames) expect(markup).toContain(`href="/components/${name}"`)
  })

  test("Foundations has Colors and Tokens, no Playground", () => {
    expect(nav.find((g) => g.label === "Foundations")!.items.map((i) => i.href)).toEqual(["/foundations/colors", "/tokens"])
  })

  test("only the current page is marked aria-current", () => {
    const markup = renderToStaticMarkup(<NavContent pathname="/components/input" />)
    expect(markup.match(/aria-current="page"/g)).toHaveLength(1)
    const onTokens = renderToStaticMarkup(<NavContent pathname="/tokens" />)
    expect(onTokens.match(/aria-current="page"/g)).toHaveLength(1)
    expect(isActive("/tokens", "/tokens/extra")).toBe(false)
  })
})

test("menu and close buttons use the same 20px icon size (nav icons are 20px)", () => {
  const code = fs.readFileSync(path.join(repoRoot, "apps/docs/app/sidebar.tsx"), "utf8")
  expect(code).toContain('<ListIcon size={20} weight="regular"')
  expect(code).toContain('<XIcon size={20} weight="regular"')
  expect(code).not.toMatch(/outline-offset/)
  expect(code).toContain("aria-[current=page]:[&_svg]:text-icon-accent")
  expect(code).not.toMatch(/\[&_svg\]:text-text-/)
})

describe("/components/[name]", () => {
  test("a page is generated for every registry:ui item, and other names 404", () => {
    expect(generateStaticParams().map((p) => p.name)).toEqual(uiNames)
    expect(dynamicParams).toBe(false)
  })

  for (const name of uiNames) {
    test(`${name} page renders its title and install command`, async () => {
      const component = components.find((c) => c.name === name)!
      const markup = renderToStaticMarkup(await ComponentPage({ params: Promise.resolve({ name }) }))
      expect(markup).toContain(`>${component.title}</h1>`)
      expect(markup).toContain(`npx shadcn add @werewolf/${name}`)
    })
  }

  test("an unknown name calls notFound", async () => {
    const error = await ComponentPage({ params: Promise.resolve({ name: "nope" }) }).then(
      () => null,
      (e: unknown) => e,
    )
    expect(isHTTPAccessFallbackError(error)).toBe(true)
    expect(getAccessFallbackHTTPStatus(error as HTTPAccessFallbackError)).toBe(404)
  })
})

describe("Getting started", () => {
  test("says the registry must be declared in components.json and only runs locally", () => {
    const markup = renderToStaticMarkup(<GettingStartedPage />)
    expect(markup).toContain("components.json")
    expect(markup).toContain("only runs locally")
    expect(markup).toContain(registryUrl)
  })

  test("the URL shown matches the repo's components.json", () => {
    const config = JSON.parse(fs.readFileSync(path.join(repoRoot, "components.json"), "utf8"))
    expect(config.registries["@werewolf"]).toBe(registryUrl)
  })
})
