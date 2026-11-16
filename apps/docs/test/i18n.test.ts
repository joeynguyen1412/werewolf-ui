import { describe, expect, test } from "vitest"
import { NextRequest } from "next/server"

import { format, getDictionary } from "@/lib/dictionaries"
import { en } from "@/lib/dictionaries/en"
import { vi } from "@/lib/dictionaries/vi"
import { LANG_COOKIE, localePath, otherLang, parsePathname } from "@/lib/i18n"
import { config, proxy } from "../proxy"
import { languageAlternates, pageMetadata, sitePaths } from "@/lib/seo"
import sitemap from "../app/sitemap"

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
      "Pro",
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
    for (const path of ["/", "/docs/tokens", "/vi/components/button", "/features", "/pricing"])
      expect(re.test(path), path).toBe(true)
    for (const path of [
      "/_next/static/chunk.js",
      "/api/x",
      "/r/button.json",
      "/r/registry.json",
      "/tokens.css",
      "/llms.txt",
      "/components/button.md",
      "/vi/components/button.md",
      "/sitemap.xml",
      "/robots.txt",
      "/favicon.ico",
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
    const res = visit("/", { "x-vercel-ip-country": "VN", "accept-language": "en-US,en;q=0.9" })
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost:3100/vi")
    expect(res.headers.get("vary")).toBe("Cookie, Accept-Language, Accept, User-Agent")
  })

  test("a browser that asks for Vietnamese first opens Vietnamese from anywhere", () => {
    for (const value of ["vi", "vi-VN,vi;q=0.9,en;q=0.8", "VI-vn"]) {
      const res = visit("/", { "x-vercel-ip-country": "DE", "accept-language": value })
      expect(res.headers.get("location"), value).toBe("http://localhost:3100/vi")
    }
  })

  test("everyone else gets English at the root, with the same Vary", () => {
    const visitors: Record<string, string>[] = [
      { "x-vercel-ip-country": "US", "accept-language": "en-US" },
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
    const res = visit("/", { cookie: `${LANG_COOKIE}=en`, "x-vercel-ip-country": "VN", "accept-language": "vi" })
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
  })

  test("an agent gets English at the root wherever it runs, and the response varies on Accept", () => {
    const vietnam = { "x-vercel-ip-country": "VN", "accept-language": "vi-VN,vi;q=0.9", cookie: `${LANG_COOKIE}=vi` }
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
      expect(res.headers.get("x-middleware-rewrite"), JSON.stringify(headers)).toBe("http://localhost:3100/en")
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
        "x-vercel-ip-country": "VN",
      })
      expect(res.status, ua).toBe(307)
      expect(res.headers.get("location"), ua).toBe("http://localhost:3100/vi")
      expect(res.headers.get("vary")).toBe("Cookie, Accept-Language, Accept, User-Agent")
    }
  })

  test("deeper paths never switch language by region", () => {
    const res = visit("/docs/tokens", { "x-vercel-ip-country": "VN", "accept-language": "vi" })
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
    const vi = pageMetadata({ lang: "vi", path: "/features", title: "t" })
    expect(vi.alternates?.canonical).toBe("/vi/features")
    expect(pageMetadata({ lang: "en", path: "/features", title: "t" }).alternates?.canonical).toBe("/features")
    expect(vi.openGraph).toMatchObject({ locale: "vi_VN" })
  })

  test("the sitemap has both versions of every page, each with the same alternates", () => {
    const entries = sitemap()
    expect(entries).toHaveLength(sitePaths().length * 2)
    for (const path of sitePaths()) {
      const english = entries.find((e) => e.url === `https://www.werewolf-ui.dev${path === "/" ? "" : path}`)
      const vietnamese = entries.find((e) => e.url === `https://www.werewolf-ui.dev/vi${path === "/" ? "" : path}`)
      expect(english, path).toBeDefined()
      expect(vietnamese, path).toBeDefined()
      expect(english!.alternates).toEqual(vietnamese!.alternates)
      expect(Object.keys(english!.alternates!.languages!)).toEqual(["en", "vi", "x-default"])
    }
  })
})
