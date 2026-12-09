import { NextResponse, type NextRequest } from "next/server"

import { LANG_COOKIE, defaultLang, type Lang } from "@/lib/i18n"

// English is served at the root through a rewrite to /en, Vietnamese lives under /vi. The matcher skips _next, /api
// and every path with a file extension (/r/<name>.json, /tokens.css, /llms.txt, the .md files, /sitemap.xml, /robots.txt,
// favicon and everything in public/), so none of them are rewritten to /en/... and 404.
export const config = { matcher: ["/((?!_next|api|.*\\..*).*)"] }

// Accept and User-Agent tell an agent from a person (isAgentRequest), so a shared cache must key on them too.
export const VARY_LANG = "Cookie, Accept-Language, Accept, User-Agent"

// Crawlers, AI agents and HTTP clients name themselves in User-Agent. Generic words first (bot, crawler, spider,
// agent), then AI fetchers whose user agents carry none of them, then command-line and library clients. Editor names
// are left out on purpose: a person can open the site in an editor's built-in browser.
const AGENT_UA =
  /bot\b|bot\/|crawl|spider|scraper|agent\b|-user\b|anthropic|claude|openai|chatgpt|gptbot|perplexity|cohere|mistral|gemini|google-extended|bytespider|ccbot|diffbot|youbot|duckassist|meta-external|curl\/|wget\/|httpie|python-requests|python-urllib|aiohttp|httpx|axios|node-fetch|undici|got \(|go-http-client|okhttp|java\/|ruby|libwww|deno\//i

// A docs page answers HTML or Markdown at one URL, chosen by Accept, so a shared cache must key on Accept.
export const VARY_ACCEPT = "Accept"

/**
 * The request prefers Markdown: Accept lists text/markdown with a weight above zero that is at least the weight of
 * text/html, or of the wildcards when text/html is not listed. "text/markdown, text/html" and "text/markdown" qualify;
 * a browser's Accept (text/html first, a wildcard at q=0.8) and a plain wildcard do not.
 */
export function wantsMarkdown(request: NextRequest): boolean {
  const weights = new Map<string, number>()
  for (const part of (request.headers.get("accept") ?? "").split(",")) {
    const [type, ...params] = part.trim().toLowerCase().split(";")
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="))
    const weight = q === undefined ? 1 : Number(q.slice(2))
    if (type && Number.isFinite(weight)) weights.set(type, weight)
  }
  const markdown = weights.get("text/markdown") ?? 0
  const html = weights.get("text/html") ?? weights.get("text/*") ?? weights.get("*/*") ?? 0
  return markdown > 0 && markdown >= html
}

/** A request from an agent rather than a person: it asks for Markdown, or its User-Agent names a bot or AI tool. */
export function isAgentRequest(request: NextRequest): boolean {
  if (/\btext\/markdown\b/i.test(request.headers.get("accept") ?? "")) return true
  const ua = request.headers.get("user-agent") ?? ""
  return AGENT_UA.test(ua)
}

export function firstVisitLang(request: NextRequest): Lang {
  // Agents read English, the language of llms.txt and the Markdown docs, wherever their server runs. Region and
  // browser language only describe a person.
  if (isAgentRequest(request)) return defaultLang
  const saved = request.cookies.get(LANG_COOKIE)?.value
  if (saved === "vi" || saved === "en") return saved
  if (request.headers.get("cf-ipcountry")?.toUpperCase() === "VN") return "vi"
  const primary = request.headers.get("accept-language")?.split(",")[0]?.split(";")[0]?.trim().toLowerCase() ?? ""
  return primary === "vi" || primary.startsWith("vi-") ? "vi" : defaultLang
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // /en/x is the same page as /x. One URL per page keeps links and search results from splitting.
  if (pathname === `/${defaultLang}` || pathname.startsWith(`/${defaultLang}/`)) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(defaultLang.length + 1) || "/"
    return NextResponse.redirect(url, 308)
  }

  // The Pro License Agreement is served at /pro/license and /vi/pro/license (next.config.mjs rewrites them to the
  // license route). The route's own URL is not a second address for it.
  if (pathname === "/license" || pathname === "/vi/license") {
    const url = request.nextUrl.clone()
    url.pathname = pathname === "/license" ? "/pro/license" : "/vi/pro/license"
    return NextResponse.redirect(url, 308)
  }

  // /pro belongs to the Pro library zone (next.config.mjs rewrites it there); it has no language prefix.
  if (pathname === "/pro" || pathname.startsWith("/pro/")) return NextResponse.next()
  // /ingest is the PostHog proxy. It sits beside /pro, so the zone rewrite does not take it, and it must not gain a language prefix.
  if (pathname === "/ingest" || pathname.startsWith("/ingest/")) return NextResponse.next()

  const vietnamese = pathname === "/vi" || pathname.startsWith("/vi/")

  // Accept: text/markdown asks for the Markdown version of the page, the one app/md serves at the page's path plus .md.
  // The Pro License Agreement (/vi/pro/license) keeps answering HTML, like /pro/license above. A page with no Markdown
  // version gets the route's 404.
  if (wantsMarkdown(request) && pathname !== "/vi/pro" && !pathname.startsWith("/vi/pro/")) {
    const page = (vietnamese ? pathname.slice("/vi".length) : pathname).replace(/\/$/, "") || "/index"
    const url = request.nextUrl.clone()
    url.pathname = `/md/${vietnamese ? "vi" : defaultLang}${page}`
    const res = NextResponse.rewrite(url)
    res.headers.set("Vary", pathname === "/" ? VARY_LANG : VARY_ACCEPT)
    return res
  }

  if (vietnamese) return NextResponse.next()

  // The saved language only applies on the root. Any deeper path keeps the language in its URL, so an English link
  // someone shares never sends the reader to /vi.
  if (pathname === "/") {
    const url = request.nextUrl.clone()
    const vietnamese = firstVisitLang(request) === "vi"
    url.pathname = vietnamese ? "/vi" : `/${defaultLang}`
    const res = vietnamese ? NextResponse.redirect(url, 307) : NextResponse.rewrite(url)
    res.headers.set("Vary", VARY_LANG)
    return res
  }

  const url = request.nextUrl.clone()
  url.pathname = `/${defaultLang}${pathname}`
  url.search = search
  return NextResponse.rewrite(url)
}
