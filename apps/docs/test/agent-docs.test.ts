import fs from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import { build } from "@werewolf-ui/tokens/build"
import { readBuiltTokens } from "@werewolf-ui/tokens/read"

import { CopyPageButton } from "@/components/copy-page-button"
import { dependencyCountFor, dependencySummary } from "@/lib/dependency-counts"
import { getDictionary } from "@/lib/dictionaries"
import { installCommand } from "@/lib/docs/release"
import { LLMS_DOCS, LLMS_OPENING, docFor, llmsTxt, markdownFor, markdownPath, pathFromMarkdown } from "@/lib/docs/all"
import { locales } from "@/lib/i18n"
import { components, firstSentence } from "@/lib/nav"
import { pageMetadata, sitePaths } from "@/lib/seo"
import { nativeStatusText } from "@/lib/native-page"
import { SPECS } from "@/lib/specs"
import { repoRoot } from "./helpers/tokens"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let pathname = "/docs/installation"
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn() }),
}))

// The pages read built token JSON. CI runs tests before build:tokens, so build it when missing.
beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/werewolf.resolver.json")))
    await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const SITE = "https://www.werewolf-ui.dev"

describe("/llms.txt", () => {
  const text = () => llmsTxt()

  test("opens with the plan's line, then Docs, then Components", () => {
    const lines = text().split("\n")
    expect(lines[0]).toBe("# Werewolf")
    expect(lines[2]).toBe(`> ${LLMS_OPENING}`)
    expect(LLMS_OPENING).toBe(
      "Werewolf: an agent-ready design system built for Agent Experience (AX). Semantic tokens, JSON component specs, React/SwiftUI/Compose components, design rules and an offline MCP server. Each link below is a Markdown version of a docs page."
    )
    expect(lines.indexOf("## Docs")).toBeGreaterThan(0)
    expect(lines.indexOf("## Components")).toBeGreaterThan(lines.indexOf("## Docs"))
  })

  test("lists each docs page with its title, its .md URL and its first sentence", () => {
    const lines = text().split("\n")
    const docs = lines.slice(lines.indexOf("## Docs") + 2, lines.indexOf("## Components") - 1)
    expect(docs).toHaveLength(LLMS_DOCS.length)
    LLMS_DOCS.forEach((p, i) => {
      const doc = docFor(p, "en")!
      expect(docs[i]).toBe(`- [${doc.title}](${SITE}${p}.md): ${firstSentence(doc.description)}`)
    })
  })

  test("lists every component with its registry description's first sentence and its dependency counts", () => {
    const lines = text().split("\n")
    const parts = lines.slice(lines.indexOf("## Components") + 2).filter(Boolean)
    expect(parts).toHaveLength(components.length)
    for (const c of components) {
      const spec = SPECS[c.name]
      const status = spec ? nativeStatusText(spec, "en") : ""
      const native = status ? ` ${status}` : ""
      const deps = dependencySummary(dependencyCountFor(c.name))
      expect(parts).toContain(`- [${c.title}](${SITE}/components/${c.name}.md): ${firstSentence(c.description)} ${deps}${native}`)
    }
  })

  test("is English only and every link is an absolute .md URL", () => {
    const urls = [...text().matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1])
    expect(urls.length).toBe(LLMS_DOCS.length + components.length)
    for (const url of urls) expect(url).toMatch(new RegExp(`^${SITE}/(docs|components)/[a-z/-]+\\.md$`))
    expect(text()).not.toMatch(/[ăâêôơưđạảãàáậầấẩẫ]/i)
    expect(text()).not.toContain("\u2014")
  })
})

describe("a .md for every page, in both languages", () => {
  test.each(locales)("%s: every page in the sitemap has Markdown that starts with its title", (lang) => {
    for (const p of sitePaths()) {
      const md = markdownFor(p, lang)
      expect(md, `${lang} ${p}`).not.toBeNull()
      expect(md!.startsWith("# "), `${lang} ${p}`).toBe(true)
      expect(md!.length, `${lang} ${p}`).toBeGreaterThan(80)
      expect(md, `${lang} ${p}`).not.toContain("\u2014")
    }
  })

  test("unknown paths have none", () => {
    for (const p of ["/nope", "/docs/nope", "/components/nope", "/docs/installation/extra", "/components/button/extra"])
      expect(markdownFor(p, "en")).toBeNull()
  })

  test("paths: the page path plus .md, with /index.md for the home page and /vi first", () => {
    expect(markdownPath("/docs/tokens", "en")).toBe("/docs/tokens.md")
    expect(markdownPath("/docs/tokens", "vi")).toBe("/vi/docs/tokens.md")
    expect(markdownPath("/", "en")).toBe("/index.md")
    expect(markdownPath("/", "vi")).toBe("/vi/index.md")
    expect(pathFromMarkdown(["index"])).toBe("/")
    expect(pathFromMarkdown(["docs", "tokens"])).toBe("/docs/tokens")
  })

  test("links inside a page point at the Markdown of that page in the same language; files keep their path", () => {
    const en = markdownFor("/docs/installation", "en")!
    expect(en).toContain(`](${SITE}/docs/design-skill.md)`)
    expect(en).toContain(`](${SITE}/tokens.css)`)
    const vi = markdownFor("/docs/installation", "vi")!
    expect(vi).toContain(`](${SITE}/vi/docs/design-skill.md)`)
    expect(vi).toContain(`](${SITE}/tokens.css)`)
    expect(vi).not.toMatch(/\]\(\/[a-z]/)
  })

  test("every link to a site page resolves to a page that has Markdown", () => {
    const pages = new Set(sitePaths().flatMap((p) => locales.map((l) => `${SITE}${markdownPath(p, l)}`)))
    for (const lang of locales) {
      for (const p of sitePaths()) {
        for (const [, url] of markdownFor(p, lang)!.matchAll(/\]\((https:\/\/www\.werewolf-ui\.dev[^)]*)\)/g)) {
          if (/\.(css|json|txt)$/.test(url)) continue
          // /pro is the other app on this host. Those pages are HTML, not docs Markdown.
          const pathname = new URL(url).pathname
          if (pathname === "/pro" || pathname.startsWith("/pro/")) continue
          expect(pages.has(url), `${lang} ${p} -> ${url}`).toBe(true)
        }
      }
    }
  })

  test("a docs page's Markdown is its own text: the page and the file share one source", () => {
    expect(markdownFor("/docs/installation", "en")).toContain("Werewolf installs with one CLI, published on npm")
    expect(markdownFor("/docs/design-skill", "vi")).toContain("Design skill là file luật cho agent code.")
  })

  test("Colors and Tokens print the built values", () => {
    const dark = readBuiltTokens(path.join(repoRoot, "dist/tokens/json"), { theme: "dark" })
      .tokens as Record<string, string>
    const colors = markdownFor("/docs/foundations/colors", "en")!
    expect(colors).toContain(`| \`color-background-page\` |`)
    expect(colors).toContain(`\`${dark["color-background-page"]}\``)
    const tokens = markdownFor("/docs/tokens", "en")!
    expect(tokens).toContain(`| \`spacing-md\` | \`${dark["spacing-md"]}\` |`)
    expect(tokens).not.toContain("color-accent`")
  })

  test("a component page has usage, examples, props, a11y and the install line", () => {
    const md = markdownFor("/components/button", "en")!
    for (const heading of ["## Usage", "### When to use", "## Examples", "## Props", "## Accessibility", "## Install"])
      expect(md).toContain(heading)
    expect(md).toContain("npx werewolf-ui add button")
    expect(md).toContain("npx werewolf-ui init")
    expect(md).toContain("| `variant` |")
    expect(md).toContain(SPECS.button.examples[0].code)
    expect(md).toMatch(/```tsx\n<Button/)
  })

  test("a Vietnamese component page uses Vietnamese headings and keeps names and code", () => {
    const md = markdownFor("/components/button", "vi")!
    for (const heading of ["## Cách dùng", "### Khi nào dùng", "## Ví dụ", "## Khả năng truy cập", "## Cài đặt"])
      expect(md).toContain(heading)
    expect(md).toContain("| `variant` |")
    expect(md).toContain("npx werewolf-ui add button")
    expect(md).toContain("npx werewolf-ui init")
  })

  test("every component has Markdown in both languages", () => {
    for (const c of components) {
      for (const lang of locales) {
        const md = markdownFor(`/components/${c.name}`, lang)!
        expect(md, `${lang} ${c.name}`).toContain(`# ${c.title}`)
        // A component newer than the published CLI installs from its registry URL (release.ts).
        expect(md).toContain(installCommand(c.name))
        expect(md).toContain("npx werewolf-ui init")
      }
    }
  })

  test("the home page Markdown has the H1", () => {
    expect(markdownFor("/", "en")).toContain("# The design system built for Agent Experience.")
    for (const lang of locales) {
      const md = markdownFor("/", lang)!
      expect(md).toContain("npx werewolf-ui init")
      expect(md).toContain("npx werewolf-ui mcp")
      expect(md).not.toMatch(/Coming:|Sắp có: CLI/)
    }
  })
})

describe("routes", () => {
  test("the Markdown route serves text/markdown, the language from the URL, and 404s the rest", async () => {
    const { GET, generateStaticParams } = await import("@/app/md/[lang]/[...path]/route")
    const get = (lang: string, p: string[]) =>
      GET(new Request("http://localhost/x"), {
        params: Promise.resolve({ lang, path: p }),
      })
    const ok = await get("vi", ["docs", "installation"])
    expect(ok.status).toBe(200)
    expect(ok.headers.get("content-type")).toBe("text/markdown; charset=utf-8")
    expect(await ok.text()).toMatch(/^# Cài đặt/)
    expect((await get("en", ["index"])).status).toBe(200)
    expect((await get("en", ["nope"])).status).toBe(404)
    expect((await get("fr", ["docs", "installation"])).status).toBe(404)
    const params = generateStaticParams()
    expect(params).toHaveLength(sitePaths().length * locales.length)
    expect(params).toContainEqual({ lang: "vi", path: ["index"] })
    expect(params).toContainEqual({
      lang: "en",
      path: ["components", "button"],
    })
  })

  test("/llms.txt is plain text", async () => {
    const { GET } = await import("@/app/llms.txt/route")
    const res = GET()
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8")
    expect((await res.text()).startsWith("# Werewolf")).toBe(true)
  })

  test("next.config rewrites /x.md and /vi/x.md to the Markdown route, Vietnamese first", async () => {
    const { default: config } = await import("../next.config.mjs")
    const rules = await config.rewrites!()
    expect(rules).toEqual([
      { source: "/ingest/static/:path*", destination: "https://eu-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/:path*", destination: "https://eu.i.posthog.com/:path*" },
      { source: "/.well-known/werewolf-registry.json", destination: "/api/registry-description" },
      { source: "/blog/rss.xml", destination: "/rss/en" },
      { source: "/vi/blog/rss.xml", destination: "/rss/vi" },
      { source: "/vi/:path+.md", destination: "/md/vi/:path+" },
      { source: "/:path+.md", destination: "/md/en/:path+" },
      // The Pro License Agreement is a page of this site under /pro, so these come before the Pro zone rules.
      { source: "/pro/license", destination: "/en/license" },
      { source: "/vi/pro/license", destination: "/vi/license" },
    ])
  })

  test("every page links to its Markdown version for agents", () => {
    expect(pageMetadata({ lang: "en", path: "/docs/tokens", title: "t" }).alternates?.types).toEqual({
      "text/markdown": "/docs/tokens.md",
    })
    expect(pageMetadata({ lang: "vi", path: "/", title: "t" }).alternates?.types).toEqual({
      "text/markdown": "/vi/index.md",
    })
  })
})
