import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test, vi } from "vitest"
import { build } from "@werewolf-ui/tokens/build"
import { renderToStaticMarkup } from "react-dom/server"

import { COMPONENT_GROUPS, components, componentHref, componentsIn, isActive, navFor } from "@/lib/nav"
import { DocsShell } from "@/components/docs-sidebar"
import { getDictionary } from "@/lib/dictionaries"
import { DocView } from "@/components/doc-view"
import { installationDoc } from "@/lib/docs/installation"
import { registryItemUrl } from "@/lib/site-url.mjs"
import { inCliCatalog } from "@/lib/docs/release"
import ComponentPage, { generateStaticParams } from "@/app/[lang]/(library)/components/[name]/page"
import {
  getAccessFallbackHTTPStatus,
  isHTTPAccessFallbackError,
  type HTTPAccessFallbackError,
} from "next/dist/client/components/http-access-fallback/http-access-fallback"
import { repoRoot } from "./helpers/tokens"
import { visibleText } from "./helpers/visible-text"

// DocsShell reads the pathname; the static render has no app router. The page tests
// below still need the real notFound.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePathname: () => "/",
  useRouter: () => ({ push: () => {} }),
}))
const en = getDictionary("en")
const viDict = getDictionary("vi")
const params = (name: string, lang = "en") => ({ params: Promise.resolve({ lang, name }) })

// Component pages read built token JSON. CI runs tests before build:tokens, so build it when missing.
beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/werewolf.resolver.json")))
    await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as {
  items: { name: string; type: string }[]
}
const uiNames = registry.items.filter((i) => i.type === "registry:ui").map((i) => i.name)

describe("docs sidebar", () => {
  const nav = navFor("en", en)
  const componentNav = navFor("en", en, "components")

  test("keeps guides separate from the component categories", () => {
    expect(nav.map((g) => g.label)).toEqual(["Get started", "Guides", "Foundations", "Reference"])
    expect(componentNav.map((g) => g.label)).toEqual(COMPONENT_GROUPS)
  })

  test("every registry:ui item is listed once, under its group, A to Z, and nothing else", () => {
    const links = componentNav.flatMap((g) => g.items.map((i) => i.href))
    expect([...links].sort()).toEqual(uiNames.map((n) => componentHref(n)).sort())
    for (const group of COMPONENT_GROUPS) {
      const titles = componentsIn(group).map((c) => c.title)
      expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, "en")))
      expect(componentNav.find((g) => g.label === group)!.items.map((i) => i.title)).toEqual(titles)
    }
  })

  test("Vietnamese labels the groups and prefixes every link with /vi", () => {
    const viNav = navFor("vi", viDict)
    const viComponents = navFor("vi", viDict, "components")
    expect(viComponents.map((g) => g.label)).toEqual(COMPONENT_GROUPS.map((group) => viDict.groups[group]))
    expect(viComponents.flatMap((g) => g.items).every((i) => i.href.startsWith("/vi/components/"))).toBe(true)
    expect(viNav.map((g) => g.label)).toEqual(["Bắt đầu", "Hướng dẫn", "Nền tảng", "Tra cứu"])
    expect(viNav.flatMap((g) => g.items).every((i) => i.href.startsWith("/vi/"))).toBe(true)
  })

  test("Get started, Guides, Foundations, then Reference, all under /docs", () => {
    expect(nav[0].items.map((i) => i.href)).toEqual(["/docs/introduction", "/docs/installation", "/docs/migration", "/docs/design-skill"])
    expect(nav[1].items.map((i) => i.href)).toEqual([
      "/docs/usage",
      "/docs/screen-patterns",
      "/docs/theming",
      "/docs/agents",
      "/docs/accessibility",
      "/docs/interaction-testing",
    ])
    expect(nav[2].items.map((i) => i.href)).toEqual([
      "/docs/foundations/colors",
      "/docs/typography",
      "/docs/iconography",
      "/docs/motion",
      "/docs/tokens",
    ])
    expect(nav[3].items.map((i) => i.href)).toEqual(["/docs/cli", "/docs/troubleshooting", "/docs/changelog", "/docs/references"])
  })

  test("renders in the Werewolf Sidebar with one current page", () => {
    const markup = renderToStaticMarkup(
      <DocsShell nav={nav} label="Docs" menuLabel="Docs menu" copyPage={null}>
        <p>page</p>
      </DocsShell>
    )
    expect(markup).toContain('data-slot="sidebar"')
    expect(markup).toContain('aria-label="Docs"')
    expect(markup).not.toContain(`href="/components/`)
    expect(markup).toContain(`href="/docs/installation"`)
    expect(isActive("/docs/tokens", "/docs/tokens/extra")).toBe(false)
  })

  test("an article page shows the same sidebar and keeps the writing off the panel", () => {
    const markup = renderToStaticMarkup(
      <DocsShell nav={nav} label="Docs" menuLabel="Docs menu" article>
        <p>page</p>
      </DocsShell>,
    )
    expect(markup).toContain('data-slot="sidebar"')
    expect(markup).toContain("md:block md:pl-safe-left")
    expect(markup).toContain('data-slot="docs-article"')
    expect(markup).not.toContain("data-canvas")
    const rail = markup.match(/<aside[^>]*data-slot="sidebar"[^>]*>/)?.[0] ?? ""
    expect(rail).toContain("bg-background-page")
    expect(rail).not.toContain("bg-background-sunken")
  })
})

test("every registry:ui item has exactly one group from the list", () => {
  const reg = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as {
    items: { name: string; type: string; categories?: string[] }[]
  }
  for (const item of reg.items.filter((i) => i.type === "registry:ui")) {
    expect(item.categories, item.name).toHaveLength(1)
    expect(COMPONENT_GROUPS as readonly string[], item.name).toContain(item.categories![0])
  }
  expect(reg.items.filter((i) => i.type === "registry:ui").length).toBe(components.length)
})

describe("/components/[name]", () => {
  test("a page is generated for every registry:ui item, and other names 404", () => {
    expect(generateStaticParams().map((p) => p.name)).toEqual(uiNames)
  })

  for (const name of uiNames) {
    test(`${name} page renders its title and install command`, async () => {
      const component = components.find((c) => c.name === name)!
      for (const lang of ["en", "vi"]) {
        const markup = renderToStaticMarkup(await ComponentPage(params(name, lang)))
        const text = visibleText(markup)
        // A long name may break before a capital, and only there.
        const heading = component.title.split(/(?<=[a-z])(?=[A-Z])/).join("<wbr/>")
        expect(markup).toContain(`>${heading}</h1>`)
        expect(text).toContain("npx werewolf-ui init")
        expect(markup).toContain(`href="${lang === "vi" ? "/vi" : ""}/docs/installation"`)
        // A component newer than the published CLI shows its registry command instead of `add <name>`.
        if (inCliCatalog(name)) {
          expect(text).toContain(`npx werewolf-ui add ${name}`)
          expect(markup).not.toContain(registryItemUrl(name))
        } else expect(text).toContain(`npx werewolf-ui add ${registryItemUrl(name)}`)
      }
    })
  }

  test("an unknown name calls notFound", async () => {
    const error = await ComponentPage(params("nope")).then(
      () => null,
      (e: unknown) => e
    )
    expect(isHTTPAccessFallbackError(error)).toBe(true)
    expect(getAccessFallbackHTTPStatus(error as HTTPAccessFallbackError)).toBe(404)
  })
})

describe("Installation", () => {
  const page = (lang: "en" | "vi") => renderToStaticMarkup(<DocView doc={installationDoc(lang)} lang={lang} tokenNames={new Set()} />)

  test("leads with CLI setup and keeps manual imports in the registry alternative", () => {
    const markup = page("en")
    const text = visibleText(markup)
    expect(text).toContain("npx werewolf-ui init")
    expect(text).toContain("npx werewolf-ui add button")
    expect(text.indexOf("npx werewolf-ui init")).toBeLessThan(text.indexOf("npx werewolf-ui add button"))
    expect(text.indexOf("npx werewolf-ui add button")).toBeLessThan(text.indexOf(`npx werewolf-ui add ${registryItemUrl("button")}`))
    expect(text).toContain(`npx werewolf-ui add ${registryItemUrl("button")}`)
    expect(text).toContain('@import "../styles/werewolf.css";')
    expect(markup).toContain("app/globals.css")
    expect(markup).toContain('href="/tokens.css"')
    expect(text).not.toContain("components.json")
    expect(text).not.toContain("only runs locally")
    // One install command, no package-manager tabs.
    expect(markup).not.toContain('role="tablist"')
  })

  test("Vietnamese keeps the commands and links to the Vietnamese design skill page", () => {
    const markup = page("vi")
    const text = visibleText(markup)
    expect(text).toContain(`npx werewolf-ui add ${registryItemUrl("button")}`)
    expect(markup).toContain('href="/vi/docs/design-skill"')
    expect(markup).toContain('href="/tokens.css"')
  })

  test("the display title is centered and the outline sits to the right of the column", () => {
    const markup = page("en")
    expect(markup).toMatch(/<h1 class="font-display text-display-1 text-balance">/)
    expect(markup).not.toContain("text-center")
    const main = markup.indexOf("<main")
    const outline = markup.indexOf('aria-label="On this page"')
    expect(main).toBeGreaterThan(-1)
    expect(outline).toBeGreaterThan(main)
    expect(markup).toContain("xl:grid-cols-[minmax(0,1fr)_calc(14rem+var(--spacing-lg))]")
    expect(markup).toContain("max-w-[720px]")
    expect(markup).not.toContain("lg:ms-auto")
  })

  test("the registry URL in components.json matches the one the install command uses", () => {
    const config = JSON.parse(fs.readFileSync(path.join(repoRoot, "components.json"), "utf8"))
    expect(config.registries["@werewolf"]).toBe(registryItemUrl("{name}"))
  })
})
