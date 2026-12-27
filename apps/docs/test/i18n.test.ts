import { existsSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, test } from "vitest"
import { NextRequest } from "next/server"

import { COMPONENT_META_DESCRIPTIONS } from "@/lib/component-meta"
import { format, getDictionary } from "@/lib/dictionaries"
import { en } from "@/lib/dictionaries/en"
import { vi } from "@/lib/dictionaries/vi"
import { docFor } from "@/lib/docs/all"
import { components } from "@/lib/nav"
import { ogShareImage, languageAlternates, pageMetadata, sitePaths } from "@/lib/seo"
import { SITE_URL } from "@/lib/site-url.mjs"
import robots from "../app/robots"
import { generateMetadata as componentMetadata } from "../app/[lang]/(library)/components/[name]/page"
import { generateMetadata as licenseMetadata } from "../app/[lang]/license/page"
import { LANG_COOKIE, localePath, locales, otherLang, parsePathname } from "@/lib/i18n"
import { config, proxy } from "../proxy"
import { lastModifiedFromMap, sourcesFor } from "@/lib/sitemap-lastmod"
import lastmod from "@/lib/sitemap-lastmod.json"
import { proHref } from "@/lib/site-zone"
import sitemap from "../app/sitemap"
import { repoRoot } from "./helpers/tokens"

const keys = (value: unknown, prefix = ""): string[] =>
  Array.isArray(value)
    ? [`${prefix}[${value.length}]`]
    : value && typeof value === "object"
      ? Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
      : [prefix]

const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []

describe("dictionaries", () => {
  test("Vietnamese has every English key, with lists of the same length, and nothing else", () => {
    expect(keys(vi)).toEqual(keys(en))
  })

  test("no value is empty and no Vietnamese string is left in English", () => {
    for (const s of [...strings(en), ...strings(vi)]) expect(s.trim(), "empty string").not.toBe("")
    // Names and a few terms are the same in both languages; anything else that matches is a missing translation.
    const SAME = new Set([
      "werewolf-ui",
      "Werewolf UI",
      "Hex",
      "Accent",
      "English",
      "Tiếng Việt",
      "#111111",
      "Copy CSS",
      "Design skill",
      "CLI",
      "Changelog",
      "Props",
      "Code",
      "Role",
      "Copy",
      "Kind",
      "Templates",
      "Blog",
      "GitHub",
      "Web",
      "iOS",
      "Android",
      "web",
      "Native",
      "{platform} {status}",
      "Native: {status}.",
    ])
    const same = keys(en).filter((k) => {
      const get = (d: unknown) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)?.[p], d)
      const [a, b] = [get(en), get(vi)]
      return typeof a === "string" && a === b && !SAME.has(a)
    })
    expect(same).toEqual([])
  })

  test("neither language uses the em dash", () => {
    for (const s of [...strings(en), ...strings(vi)]) expect(s).not.toContain("\u2014")
  })

  test("format fills placeholders and throws on a missing value", () => {
    expect(format("{count} components", { count: 37 })).toBe("37 components")
    expect(() => format("{count} components", {})).toThrow(/count/)
  })

  test("the button is Bắt đầu, the sidebar page is Cài đặt", () => {
    expect(vi.header.getStarted).toBe("Bắt đầu")
    expect(vi.nav.installation).toBe("Cài đặt")
    expect(getDictionary("vi")).toBe(vi)
  })
})

describe("paths", () => {
  test("English stays at the root, Vietnamese is under /vi", () => {
    expect(localePath("en", "/docs/tokens")).toBe("/docs/tokens")
    expect(localePath("vi", "/docs/tokens")).toBe("/vi/docs/tokens")
    expect(localePath("en", "/")).toBe("/")
    expect(localePath("vi", "/")).toBe("/vi")
  })

  test("parsePathname reads the language and gives the page without it", () => {
    expect(parsePathname("/vi/docs/tokens")).toEqual({
      lang: "vi",
      path: "/docs/tokens",
    })
    expect(parsePathname("/vi")).toEqual({ lang: "vi", path: "/" })
    expect(parsePathname("/docs/tokens")).toEqual({
      lang: "en",
      path: "/docs/tokens",
    })
    expect(parsePathname("/")).toEqual({ lang: "en", path: "/" })
    expect(otherLang("en")).toBe("vi")
  })
})

describe("proxy", () => {
  const run = (path: string, cookie?: string) =>
    proxy(
      new NextRequest(
        `http://localhost:3100${path}`,
        cookie ? { headers: { cookie: `${LANG_COOKIE}=${cookie}` } } : undefined
      )
    )

  test("rewrites an unprefixed path to /en", () => {
    const res = run("/docs/tokens?x=1")
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en/docs/tokens?x=1")
    expect(run("/").headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
  })

  test("lets /vi through", () => {
    for (const path of ["/vi", "/vi/docs/tokens"]) {
      const res = run(path)
      expect(res.headers.get("x-middleware-rewrite")).toBeNull()
      expect(res.headers.get("location")).toBeNull()
    }
  })

  test("redirects /en/... to the unprefixed URL", () => {
    const res = run("/en/docs/tokens")
    expect(res.status).toBe(308)
    expect(res.headers.get("location")).toBe("http://localhost:3100/docs/tokens")
    expect(run("/en").headers.get("location")).toBe("http://localhost:3100/")
  })

  test("the saved language only applies on the root", () => {
    expect(run("/", "vi").headers.get("location")).toBe("http://localhost:3100/vi")
    expect(run("/docs/tokens", "vi").headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en/docs/tokens")
    expect(run("/", "en").headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
  })

  test("the matcher skips _next, /api and every path with a file extension", () => {
    const re = new RegExp(`^${config.matcher[0]}$`)
    for (const path of ["/", "/docs/tokens", "/vi/components/button", "/pricing"])
      expect(re.test(path), path).toBe(true)
    for (const path of [
      "/_next/static/chunk.js",
      "/api/x",
      "/r/button.json",
      "/r/registry.json",
      "/tokens.css",
      "/llms.txt",
      "/llms-full.txt",
      "/components/button.md",
      "/vi/components/button.md",
      "/sitemap.xml",
      "/robots.txt",
      "/favicon.ico",
      "/og/og-default.png",
      "/og/og-vi.png",
    ]) {
      expect(re.test(path), path).toBe(false)
    }
  })

  const visit = (path: string, headers: Record<string, string>) =>
    proxy(new NextRequest(`http://localhost:3100${path}`, { headers }))

  test("the ingest proxy keeps its path", () => {
    const res = visit("/ingest/e", { "accept-language": "vi-VN" })
    expect(res.headers.get("x-middleware-rewrite")).toBeNull()
    expect(res.headers.get("location")).toBeNull()
  })

  test("a first visit from Vietnam opens the Vietnamese home page", () => {
    const res = visit("/", { "cf-ipcountry": "VN", "accept-language": "en-US,en;q=0.9" })
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost:3100/vi")
    expect(res.headers.get("vary")).toBe("Cookie, Accept-Language, Accept, User-Agent")
  })

  test("a browser that asks for Vietnamese first opens Vietnamese from anywhere", () => {
    for (const value of ["vi", "vi-VN,vi;q=0.9,en;q=0.8", "VI-vn"]) {
      const res = visit("/", { "cf-ipcountry": "DE", "accept-language": value })
      expect(res.headers.get("location"), value).toBe("http://localhost:3100/vi")
    }
  })

  test("everyone else gets English at the root, with the same Vary", () => {
    const visitors: Record<string, string>[] = [
      { "cf-ipcountry": "US", "accept-language": "en-US" },
      {},
      { "accept-language": "fr-FR,vi;q=0.5" },
    ]
    for (const headers of visitors) {
      const res = visit("/", headers)
      expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
      expect(res.headers.get("vary")).toBe("Cookie, Accept-Language, Accept, User-Agent")
    }
  })

  test("a saved choice beats the region and the browser", () => {
    const res = visit("/", { cookie: `${LANG_COOKIE}=en`, "cf-ipcountry": "VN", "accept-language": "vi" })
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
  })

  test("an agent gets English at the root wherever it runs, and the response varies on Accept", () => {
    const vietnam = { "cf-ipcountry": "VN", "accept-language": "vi-VN,vi;q=0.9", cookie: `${LANG_COOKIE}=vi` }
    const agents: Record<string, string>[] = [
      { accept: "text/markdown" },
      { accept: "text/markdown, text/html;q=0.9" },
      { "user-agent": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)" },
      { "user-agent": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)" },
      { "user-agent": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot" },
      { "user-agent": "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)" },
      { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
      { "user-agent": "curl/8.7.1" },
      { "user-agent": "python-requests/2.32.3" },
      { "user-agent": "node-fetch" },
    ]
    for (const headers of agents) {
      const res = visit("/", { ...vietnam, ...headers })
      // An agent that asks for Markdown gets the English Markdown of the home page (test/markdown-negotiation.test.ts).
      const target = headers.accept ? "/md/en/index" : "/en"
      expect(res.headers.get("x-middleware-rewrite"), JSON.stringify(headers)).toBe("http://localhost:3100" + target)
      expect(res.headers.get("location"), JSON.stringify(headers)).toBeNull()
      expect(res.headers.get("vary")).toContain("Accept")
    }
  })

  test("people keep the region and browser language at the root", () => {
    const browsers = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:131.0) Gecko/20100101 Firefox/131.0",
    ]
    for (const ua of browsers) {
      const res = visit("/", {
        "user-agent": ua,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "cf-ipcountry": "VN",
      })
      expect(res.status, ua).toBe(307)
      expect(res.headers.get("location"), ua).toBe("http://localhost:3100/vi")
      expect(res.headers.get("vary")).toBe("Cookie, Accept-Language, Accept, User-Agent")
    }
  })

  test("deeper paths never switch language by region", () => {
    const res = visit("/docs/tokens", { "cf-ipcountry": "VN", "accept-language": "vi" })
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en/docs/tokens")
    expect(res.headers.get("location")).toBeNull()
  })
})

describe("SEO", () => {
  test("every page links to both languages and x-default points at English", () => {
    expect(languageAlternates("/docs/tokens")).toEqual({
      en: "/docs/tokens",
      vi: "/vi/docs/tokens",
      "x-default": "/docs/tokens",
    })
  })

  test("each version's canonical is itself, never the English page", () => {
    const vi = pageMetadata({ lang: "vi", path: "/pricing", title: "t" })
    expect(vi.alternates?.canonical).toBe("/vi/pricing")
    expect(pageMetadata({ lang: "en", path: "/pricing", title: "t" }).alternates?.canonical).toBe("/pricing")
    expect(vi.openGraph).toMatchObject({ locale: "vi_VN", images: [ogShareImage("vi")] })
    expect(vi.twitter).toMatchObject({ card: "summary_large_image", images: [ogShareImage("vi").url] })
    expect(ogShareImage("en").url.startsWith(`${SITE_URL}/`)).toBe(true)
    expect(ogShareImage("vi").url.startsWith(`${SITE_URL}/`)).toBe(true)
    expect(existsSync(join(process.cwd(), "public", "og", "og-default.png"))).toBe(true)
    expect(existsSync(join(process.cwd(), "public", "og", "og-vi.png"))).toBe(true)
  })

  test("pageMetadata picks the share image by language and sets a large image card", () => {
    const en = pageMetadata({ lang: "en", path: "/", title: "Home", description: "Desc", ogTitle: "The design system built for Agent Experience." })
    const vi = pageMetadata({ lang: "vi", path: "/", title: "Trang chủ", description: "Mô tả" })
    expect(en.openGraph?.images).toEqual([ogShareImage("en")])
    expect(vi.openGraph?.images).toEqual([ogShareImage("vi")])
    expect(en.twitter).toEqual({
      card: "summary_large_image",
      title: "The design system built for Agent Experience.",
      description: "Desc",
      images: [ogShareImage("en").url],
    })
    expect(vi.twitter).toEqual({
      card: "summary_large_image",
      title: "Trang chủ",
      description: "Mô tả",
      images: [ogShareImage("vi").url],
    })
  })

  test("the sitemap has both versions of every page, each with the same alternates", () => {
    const entries = sitemap()
    expect(entries).toHaveLength(sitePaths().length * 2)
    for (const path of sitePaths()) {
      const englishUrl =
        path === "/pricing"
          ? `https://www.werewolf-ui.dev${proHref("en", "/pricing")}`
          : `https://www.werewolf-ui.dev${path === "/" ? "" : path}`
      const vietnameseUrl =
        path === "/pricing"
          ? `https://www.werewolf-ui.dev${proHref("vi", "/pricing")}`
          : `https://www.werewolf-ui.dev/vi${path === "/" ? "" : path}`
      const english = entries.find((e) => e.url === englishUrl)
      const vietnamese = entries.find((e) => e.url === vietnameseUrl)
      expect(english, path).toBeDefined()
      expect(vietnamese, path).toBeDefined()
      expect(english!.alternates).toEqual(vietnamese!.alternates)
      expect(Object.keys(english!.alternates!.languages!)).toEqual(["en", "vi", "x-default"])
    }
  })

  test("/features is removed from the sitemap and markdown routes", () => {
    expect(sitePaths()).not.toContain("/features")
    expect(docFor("/features", "en")).toBeNull()
    expect(docFor("/features", "vi")).toBeNull()
  })

  test("/pro/license has EN and VI meta descriptions within 140-160 characters", async () => {
    for (const lang of ["en", "vi"] as const) {
      const meta = await licenseMetadata({ params: Promise.resolve({ lang }) })
      const desc = meta.description?.normalize("NFC") ?? ""
      expect(desc.length, `/pro/license ${lang}`).toBeGreaterThanOrEqual(140)
      expect(desc.length, `/pro/license ${lang}`).toBeLessThanOrEqual(160)
      expect(meta.openGraph?.description).toBe(meta.description)
    }
  })

  test("every component has EN and VI SEO meta descriptions within 140-160 characters", async () => {
    expect(Object.keys(COMPONENT_META_DESCRIPTIONS).sort()).toEqual(components.map((c) => c.name).sort())
    for (const component of components) {
      for (const lang of ["en", "vi"] as const) {
        const meta = await componentMetadata({ params: Promise.resolve({ lang, name: component.name }) })
        const desc = meta.description?.normalize("NFC") ?? ""
        expect(desc, `${component.name} ${lang}`).toBe(COMPONENT_META_DESCRIPTIONS[component.name][lang])
        expect(desc.length, `${component.name} ${lang} (${desc.length})`).toBeGreaterThanOrEqual(140)
        expect(desc.length, `${component.name} ${lang} (${desc.length})`).toBeLessThanOrEqual(160)
        expect(meta.openGraph?.description).toBe(meta.description)
      }
    }
  })
  test("the sitemap lists the live Pro pricing URLs, not the ones that redirect", () => {
    const urls = sitemap().map((e) => e.url)
    expect(urls).toContain("https://www.werewolf-ui.dev/pro/pricing")
    expect(urls).toContain("https://www.werewolf-ui.dev/pro/vi/pricing")
    expect(urls).not.toContain("https://www.werewolf-ui.dev/pricing")
    expect(urls).not.toContain("https://www.werewolf-ui.dev/vi/pricing")
    const pricing = sitemap().find((e) => e.url === "https://www.werewolf-ui.dev/pro/pricing")
    expect(pricing!.alternates!.languages).toEqual({
      en: "https://www.werewolf-ui.dev/pro/pricing",
      vi: "https://www.werewolf-ui.dev/pro/vi/pricing",
      "x-default": "https://www.werewolf-ui.dev/pro/pricing",
    })
  })

  test("robots.txt allows the public site, lists both sitemaps, and blocks private Pro routes", () => {
    const file = robots()
    expect(file.rules).toEqual({
      userAgent: "*",
      allow: "/",
      disallow: [
        "/pro/account",
        "/pro/login",
        "/pro/checkout",
        "/pro/device",
        "/pro/thanks",
        "/pro/vi/account",
        "/pro/vi/login",
        "/pro/vi/checkout",
        "/pro/vi/device",
        "/pro/vi/thanks",
        "/pro/api/",
        "/pro/render/",
        "/pro/r/",
      ],
    })
    expect(file.sitemap).toEqual([
      "https://www.werewolf-ui.dev/sitemap.xml",
      "https://www.werewolf-ui.dev/pro/sitemap.xml",
    ])
  })

  test("every sitemap source file exists, and lastModified comes only from the committed JSON", () => {
    const entries = sitemap()
    for (const page of sitePaths()) {
      for (const lang of locales) {
        const files = sourcesFor(page, lang)
        const url =
          page === "/pricing"
            ? `https://www.werewolf-ui.dev${proHref(lang, "/pricing")}`
            : lang === "en"
              ? `https://www.werewolf-ui.dev${page === "/" ? "" : page}`
              : `https://www.werewolf-ui.dev/vi${page === "/" ? "" : page}`
        const entry = entries.find((item) => item.url === url)
        if (page === "/pricing") {
          expect(files, page).toEqual([])
          expect(entry?.lastModified, url).toBeUndefined()
          continue
        }
        expect(files.length, page).toBeGreaterThan(0)
        for (const file of files) {
          expect(existsSync(join(repoRoot, file)), file).toBe(true)
        }
        const expected = lastModifiedFromMap(lastmod, page, lang)
        expect(entry?.lastModified, url).toEqual(expected)
        if (expected) expect(expected, url).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      }
    }
  })
})
