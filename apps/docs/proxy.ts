import { NextResponse, type NextRequest } from "next/server"

import { LANG_COOKIE, defaultLang } from "@/lib/i18n"

// English is served at the root through a rewrite to /en, Vietnamese lives under /vi. The matcher skips _next, /api
// and every path with a file extension (/r/*.json, /tokens.css, /llms.txt, the .md files, /sitemap.xml, /robots.txt,
// favicon and everything in public/), so none of them are rewritten to /en/... and 404.
export const config = { matcher: ["/((?!_next|api|.*\\..*).*)"] }

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // /en/x is the same page as /x. One URL per page keeps links and search results from splitting.
  if (pathname === `/${defaultLang}` || pathname.startsWith(`/${defaultLang}/`)) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(defaultLang.length + 1) || "/"
    return NextResponse.redirect(url, 308)
  }

  if (pathname === "/vi" || pathname.startsWith("/vi/")) return NextResponse.next()
  // /pro belongs to the Pro library zone (next.config.mjs rewrites it there); it has no language prefix.
  if (pathname === "/pro" || pathname.startsWith("/pro/")) return NextResponse.next()

  // The saved language only applies on the root. Any deeper path keeps the language in its URL, so an English link
  // someone shares never sends the reader to /vi.
  if (pathname === "/" && request.cookies.get(LANG_COOKIE)?.value === "vi") {
    const url = request.nextUrl.clone()
    url.pathname = "/vi"
    return NextResponse.redirect(url)
  }

  const url = request.nextUrl.clone()
  url.pathname = `/${defaultLang}${pathname}`
  url.search = search
  return NextResponse.rewrite(url)
}
