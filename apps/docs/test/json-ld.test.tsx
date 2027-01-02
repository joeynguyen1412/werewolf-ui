import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, test, vi } from "vitest"
import { build } from "@werewolf-ui/tokens/build"

// A static render has no app router mounted.
vi.mock("next/navigation", async (actual) => ({
  ...(await actual<typeof import("next/navigation")>()),
  useRouter: () => ({ push() {}, replace() {}, prefetch() {}, back() {}, forward() {}, refresh() {} }),
}))

import { JsonLd } from "@/components/json-ld"
import { getDictionary } from "@/lib/dictionaries"
import { DOC_SLUGS, loadDoc } from "@/lib/docs"
import type { Block, DocSection } from "@/lib/docs/types"
import { CLI_VERSION } from "@/lib/docs/release"
import { locales } from "@/lib/i18n"
import {
  absoluteUrl,
  breadcrumbList,
  componentBreadcrumbs,
  docsBreadcrumbs,
  faqPageJsonLd,
  faqQuestions,
  homeJsonLd,
} from "@/lib/json-ld"
import { componentPath, components } from "@/lib/nav"
import { SITE_URL, registryItemUrl } from "@/lib/site-url.mjs"
import { repoRoot } from "./helpers/tokens"

// Pages read built token JSON. CI runs tests before build:tokens, so build it when missing.
beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/werewolf.resolver.json")))
    await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const PAID_KEYS = /^(offers|price|priceCurrency|priceSpecification)$/i
const PAID_TYPES = new Set(["Offer", "AggregateOffer"])

function collect(value: unknown, keys: string[] = [], types: string[] = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => collect(item, keys, types))
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.push(key)
      if (key === "@type" && typeof child === "string") types.push(child)
      collect(child, keys, types)
    }
  }
  return { keys, types }
}

function expectNoPaid(data: unknown) {
  const { keys, types } = collect(data)
  expect(keys.filter((key) => PAID_KEYS.test(key))).toEqual([])
  expect(types.filter((type) => PAID_TYPES.has(type))).toEqual([])
}

function jsonLdFrom(html: string) {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((match) => JSON.parse(match[1]))
}

describe("home JSON-LD", () => {
  test("emits Organization, WebSite and SoftwareApplication, using the existing description and no paid offer", () => {
    for (const lang of locales) {
      const data = homeJsonLd(lang)
      const graph = data["@graph"]
      expect(graph.map((node: { "@type": string }) => node["@type"])).toEqual([
        "Organization",
        "WebSite",
        "SoftwareApplication",
      ])
      const description = getDictionary(lang).titles.homeDescription
      expect(graph[1].description).toBe(description)
      expect(graph[2].description).toBe(description)
      expect(graph[1].url).toBe(absoluteUrl(lang, "/"))
      expect(graph[2].url).toBe(absoluteUrl(lang, "/"))
      expect(graph[1].inLanguage).toBe(lang === "vi" ? "vi-VN" : "en-US")
      expect(graph[2].isAccessibleForFree).toBe(true)
      expect(graph[2].softwareVersion).toBe(CLI_VERSION)
      expectNoPaid(data)
    }
  })

  test("English home uses the bare origin, Vietnamese uses /vi", () => {
    expect(absoluteUrl("en", "/")).toBe(SITE_URL)
    expect(absoluteUrl("vi", "/")).toBe(`${SITE_URL}/vi`)
  })
})

describe("breadcrumb JSON-LD", () => {
  test("docs pages go Werewolf, Docs, then the page, and Docs points at installation", () => {
    expect(docsBreadcrumbs("en", "/docs/theming", "Theming")).toEqual([
      { name: "Werewolf", path: "/" },
      { name: "Docs", path: "/docs/installation" },
      { name: "Theming", path: "/docs/theming" },
    ])
    const vi = docsBreadcrumbs("vi", "/docs/theming", "Theme")
    expect(vi[1].name).toBe("Tài liệu")
    const list = breadcrumbList("vi", vi)
    expect(list.itemListElement[0].item).toBe(`${SITE_URL}/vi`)
    expect(list.itemListElement[1].item).toBe(`${SITE_URL}/vi/docs/installation`)
    expectNoPaid(list)
  })

  test("the installation page does not repeat Docs as a middle crumb", () => {
    expect(docsBreadcrumbs("en", "/docs/installation", "Installation")).toEqual([
      { name: "Werewolf", path: "/" },
      { name: "Installation", path: "/docs/installation" },
    ])
  })

  test("component pages go Werewolf, Components, then the component", () => {
    expect(componentBreadcrumbs("en", componentPath("button"), "Button")).toEqual([
      { name: "Werewolf", path: "/" },
      { name: "Components", path: "/components" },
      { name: "Button", path: "/components/button" },
    ])
    expect(componentBreadcrumbs("vi", "/components", "Component")).toEqual([
      { name: "Werewolf", path: "/" },
      { name: "Component", path: "/components" },
    ])
  })
})

describe("FAQPage JSON-LD", () => {
  test("uses the troubleshooting questions in both languages, as plain text", () => {
    for (const lang of locales) {
      const data = faqPageJsonLd(lang)
      const expected = faqQuestions(loadDoc("troubleshooting", lang).sections)
      expect(data["@type"]).toBe("FAQPage")
      expect(data.mainEntity).toHaveLength(expected.length)
      expect(data.mainEntity.length).toBeGreaterThan(10)
      expect(data.mainEntity.map((question: { name: string }) => question.name)).toEqual(expected.map((question) => question.name))
      for (const question of data.mainEntity) {
        expect(question.acceptedAnswer.text).not.toMatch(/\[.+\]\(.+\)/)
        expect(question.acceptedAnswer.text).not.toContain("`")
      }
      expectNoPaid(data)
    }
  })

  test("strips markdown links in the free and paid question", () => {
    const question = faqPageJsonLd("en").mainEntity.find((item: { name: string }) => item.name === "What is free and what is paid?")
    expect(question).toBeDefined()
    expect(question!.acceptedAnswer.text).toContain("Templates page")
    expect(question!.acceptedAnswer.text).not.toContain("https://www.werewolf-ui.dev/pro")
    expect(question!.acceptedAnswer.text).toContain("support@werewolf-ui.dev")
  })

  test("the WW_COMPONENT answer includes the install command and omits the catalog list", () => {
    for (const lang of locales) {
      const question = faqPageJsonLd(lang).mainEntity.find((item: { name: string }) => item.name.includes("WW_COMPONENT"))
      expect(question).toBeDefined()
      expect(question!.acceptedAnswer.text).toContain("npx werewolf-ui add")
      expect(question!.acceptedAnswer.text).toContain(registryItemUrl("button"))
      expect(question!.acceptedAnswer.text).not.toContain("None right now")
      expect(question!.acceptedAnswer.text).not.toContain("Hiện chưa có")
      expect(question!.acceptedAnswer.text).not.toContain("newer than the published CLI")
      expect(question!.acceptedAnswer.text).not.toContain("mới hơn bản CLI đã phát hành")
    }
  })

  test("every other FAQ answer is the section's prose and command", () => {
    const leaves = (sections: DocSection[]): DocSection[] =>
      sections.flatMap((section) => (section.sections?.length ? leaves(section.sections) : [section]))
    const strip = (text: string) =>
      text
        .replace(/\[([^\]]+)\](\([^)]+\))/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
    const expectedAnswer = (blocks: Block[]) =>
      blocks
        .flatMap((block) => {
          if (block.type === "p") return [strip(block.text)]
          if (block.type === "code") return [block.code]
          return []
        })
        .join(" ")

    for (const lang of locales) {
      const questions = faqPageJsonLd(lang).mainEntity
      for (const section of leaves(loadDoc("troubleshooting", lang).sections)) {
        const name = strip(section.title)
        if (name.includes("WW_COMPONENT")) continue
        const question = questions.find((item: { name: string }) => item.name === name)
        expect(question, name).toBeDefined()
        expect(question!.acceptedAnswer.text).toBe(expectedAnswer(section.blocks))
        expect(question!.acceptedAnswer.text.length).toBeGreaterThan(0)
        const prose = section.blocks.find((block) => block.type === "p")
        if (prose && prose.type === "p") expect(question!.acceptedAnswer.text).toContain(strip(prose.text))
        const command = section.blocks.find((block) => block.type === "code")
        if (command && command.type === "code") expect(question!.acceptedAnswer.text).toContain(command.code)
        for (const block of section.blocks) {
          if (block.type === "list") {
            for (const item of block.items) expect(question!.acceptedAnswer.text).not.toContain(strip(item))
          }
        }
      }
    }
  })
})

describe("no paid offers on any docs or component JSON-LD", () => {
  test("every docs slug, colors, tokens, the component index and every component", () => {
    for (const lang of locales) {
      expectNoPaid(homeJsonLd(lang))
      expectNoPaid(faqPageJsonLd(lang))
      for (const slug of DOC_SLUGS) {
        const doc = loadDoc(slug, lang)
        expectNoPaid(breadcrumbList(lang, docsBreadcrumbs(lang, doc.path, doc.title)))
      }
      expectNoPaid(breadcrumbList(lang, docsBreadcrumbs(lang, "/docs/tokens", getDictionary(lang).nav.tokens)))
      expectNoPaid(breadcrumbList(lang, docsBreadcrumbs(lang, "/docs/foundations/colors", getDictionary(lang).nav.colors)))
      expectNoPaid(breadcrumbList(lang, componentBreadcrumbs(lang, "/components", getDictionary(lang).header.components)))
      for (const component of components) {
        expectNoPaid(breadcrumbList(lang, componentBreadcrumbs(lang, componentPath(component.name), component.title)))
      }
    }
  })
})

describe("JsonLd markup", () => {
  test("is a ld+json script and escapes <", () => {
    const html = renderToStaticMarkup(<JsonLd data={{ hello: "a<b" }} />)
    expect(html).toContain('type="application/ld+json"')
    expect(html).toContain("\\u003c")
    expect(html).not.toContain("a<b")
    expect(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1])).toEqual({ hello: "a<b" })
  })
})

describe("pages emit the script", () => {
  test("home, docs, troubleshooting, colors, tokens, component and the component index", async () => {
    const { default: Home } = await import("@/app/[lang]/page")
    const { default: DocPage } = await import("@/app/[lang]/(docs)/docs/[slug]/page")
    const { default: ColorsPage } = await import("@/app/[lang]/(docs)/docs/foundations/colors/page")
    const { default: TokensPage } = await import("@/app/[lang]/(docs)/docs/tokens/page")
    const { default: ComponentPage } = await import("@/app/[lang]/(library)/components/[name]/page")
    const { default: ComponentsIndexPage } = await import("@/app/[lang]/(library)/components/page")

    const home = jsonLdFrom(renderToStaticMarkup(await Home({ params: Promise.resolve({ lang: "en" }) })))
    expect(home).toHaveLength(1)
    expect(home[0]["@graph"].map((node: { "@type": string }) => node["@type"])).toEqual([
      "Organization",
      "WebSite",
      "SoftwareApplication",
    ])

    const install = jsonLdFrom(
      renderToStaticMarkup(await DocPage({ params: Promise.resolve({ lang: "en", slug: "installation" }) })),
    )
    expect(install).toHaveLength(1)
    expect(install[0]["@type"]).toBe("BreadcrumbList")

    const faq = jsonLdFrom(
      renderToStaticMarkup(await DocPage({ params: Promise.resolve({ lang: "vi", slug: "troubleshooting" }) })),
    )
    expect(faq.map((data) => data["@type"]).sort()).toEqual(["BreadcrumbList", "FAQPage"])

    const colors = jsonLdFrom(renderToStaticMarkup(await ColorsPage({ params: Promise.resolve({ lang: "en" }) })))
    expect(colors[0]["@type"]).toBe("BreadcrumbList")
    expect(colors[0].itemListElement.at(-1).name).toBe(getDictionary("en").nav.colors)

    const tokens = jsonLdFrom(renderToStaticMarkup(await TokensPage({ params: Promise.resolve({ lang: "en" }) })))
    expect(tokens[0].itemListElement.at(-1).name).toBe(getDictionary("en").nav.tokens)

    const button = jsonLdFrom(
      renderToStaticMarkup(await ComponentPage({ params: Promise.resolve({ lang: "en", name: "button" }) })),
    )
    expect(button[0].itemListElement.at(-1).name).toBe("Button")

    const index = jsonLdFrom(renderToStaticMarkup(await ComponentsIndexPage({ params: Promise.resolve({ lang: "vi" }) })))
    expect(index[0].itemListElement).toHaveLength(2)
    expect(index[0].itemListElement[1].name).toBe("Component")
  })
})
