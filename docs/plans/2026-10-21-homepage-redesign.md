# Homepage Redesign and Shared Site Header Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-parallel-execution` (recommended) or inline execution via `finishing-execution` to implement task-by-task. Steps use `- [ ]` checkboxes.

**Goal:** Ship the redesigned homepage (copy from `docs/plans/2026-10-16-homepage-copy.md`) and one leaner site header with account state, theme and language moved to the sidebar and footer, and first-visit language by region.

**Architecture:** Everything lives in `apps/docs` (public, MIT). Pro features reach the docs only over same-origin HTTP: the session and access endpoints under `/pro/api/*`, the effects stylesheet and script under `/pro/effects.*`, and Pro screens in iframes under `/pro/render/*`. Without `WEREWOLF_PRO_ORIGIN` every one of those paths is skipped and the site stays complete. The Pro side of the contract is a separate plan in the private repository (see "Pro contract" at the end).

**Tech Stack:** Next.js 16 (App Router, `proxy.ts`), React 19, Tailwind v4 with Werewolf token utilities, registry components in `registry/werewolf/ui`, Vitest 5 with jsdom for browser tests.

Spec: [docs/specs/2026-10-21-homepage-redesign-design.md](../specs/2026-10-21-homepage-redesign-design.md).

## Global Constraints

- Work in this worktree on branch `claude/homepage-redesign-c257f7`. Never commit on `main`.
- Run one test file: `npm test -w @werewolf-ui/docs -- test/<file>`. Run all: `npm test`. Typecheck: `npm run typecheck -w @werewolf-ui/docs`.
- No new dependencies.
- Tokens only: no hex, `rgb()`, `hsl()`, `oklch()` or named colors; spacing classes from the `spacing-*` tokens (`p-md`, `gap-sm`); stacking only `z-sticky`, `z-overlay`, `z-popover`, `z-toast`, `z-tooltip`; opacity only `opacity-pending|disabled|subtle|0|100`; no `dark:` variants; no color alpha.
- Focus: `focus-visible:focus-ring`. Interactive motion: `transition-control duration-fast ease-standard`. Arrivals: `duration-medium`/`duration-slow` with `ease-enter`. Reduced motion shows the final state.
- Icons: Tabler `Icon*` names, always pass `size` (16 in controls, 20 in navigation), outline by default.
- Text over `color-accent` only `text-text-on-accent`.
- Write `npx werewolf-ui ...` in anything a user runs. Never `npx wolf`.
- No em dash character in any file (`rg -n "\x{2014}" <files>` prints nothing).
- Never name another design system, library or product as a source (`apps/docs/test/no-references.test.ts`).
- No new code comments except directives (`/* webpackIgnore: true */`). Put the why in the commit body.
- Never copy Pro source into this repository. Only `data-*` attribute names, URLs and response shapes cross over.
- Environment: `WEREWOLF_PRO_ORIGIN` (server, existing), `NEXT_PUBLIC_PRO_ACCOUNTS=1` (accounts on), `NEXT_PUBLIC_HOME_WORKS_WITH=1` (Works with strip on).
- Effects rules (Pro): never on forms, tables, navigation, menus, dialogs or data controls; vivid color never behind text; aurora keeps text out of the bottom third of its host; `data-beam` never on a button, link or form control; `data-glow` and `data-shimmer` never on one element.

## File map

| File | Responsibility | Task |
| --- | --- | --- |
| `apps/docs/proxy.ts` | First-visit language rule on `/` | 1 |
| `apps/docs/lib/pro-zone.ts` | Pro URLs, env switches, login and zone hrefs | 2 |
| `apps/docs/lib/pro-account.ts` | Load the Pro session and access over HTTP, sign out | 2 |
| `apps/docs/lib/site-links.ts` | GitHub and npm URLs | 2 |
| `apps/docs/components/header-search.tsx` | Search button, Cmd/Ctrl+K, palette, for every page | 3 |
| `apps/docs/components/docs-sidebar.tsx` | Drops search, gains a sidebar footer slot | 3, 4 |
| `apps/docs/components/prefs-row.tsx` | Mode, Theme panel and language in one row | 4 |
| `apps/docs/components/theme-panel.tsx` | Trigger variants `button`, `icon`, `text` | 4 |
| `apps/docs/components/account-slot.tsx` | Sign in link or account menu | 5 |
| `apps/docs/lib/github-stars.ts` | Star count with revalidation | 6 |
| `apps/docs/components/github-link.tsx` | GitHub icon button with the count | 6 |
| `apps/docs/components/presale-bar.tsx` | Dismissible pre-sale bar | 6 |
| `apps/docs/lib/site-prefs.ts` | Restores the pre-sale dismissal before paint | 6 |
| `apps/docs/components/site-header.tsx`, `site-nav.tsx`, `site-header-frame.tsx`, `mobile-menu.tsx` | The shared header | 7 |
| `apps/docs/components/site-footer.tsx` | Footer on every page | 8 |
| `apps/docs/app/[lang]/layout.tsx`, `app/[lang]/(docs)/layout.tsx` | Wire header, footer, sidebar footer | 7, 8 |
| `apps/docs/lib/dictionaries/en.ts`, `vi.ts` | New chrome strings | 3 to 8 |
| `apps/docs/lib/docs/home.ts` | Homepage copy model, prompt builder, Markdown version | 9 |
| `apps/docs/components/home/pro-effects.tsx` | Loads the Pro effects stylesheet and spotlight script | 10 |
| `apps/docs/components/home/reveal.tsx` | Reveal on scroll | 10 |
| `apps/docs/components/home/hero.tsx`, `copy-prompt.tsx`, `hero-tiles.tsx` | Section 1 | 11 |
| `apps/docs/app/globals.css` | `hero-drift` keyframes | 11 |
| `apps/docs/components/home/compare-slider.tsx`, `compare-screens.tsx` | Section 3 | 12 |
| `apps/docs/components/home/inside-bento.tsx` | Section 4 | 13 |
| `apps/docs/components/home/live-demo.tsx`, `theme-playground.tsx`, `pro-screens.tsx` | Sections 5 and 6 | 14 |
| `apps/docs/components/home-page.tsx`, `app/[lang]/page.tsx` | Sections 2, 7, 8, 9 and assembly | 15 |
| `docs/DECISIONS.md`, `DESIGN.md`, `AGENTS.md`, the spec | Rule changes and status | 16 |

---

### Task 1: First-visit language by region

**Files:**

- Modify: `apps/docs/proxy.ts`
- Test: `apps/docs/test/i18n.test.ts` (add to `describe("proxy")`)

**Interfaces:**

- Produces: `firstVisitLang(request: NextRequest): Lang`, `VARY_LANG = "Cookie, Accept-Language"` (both exported from `proxy.ts`).

- [ ] **Step 1: Write the failing tests.** Append inside `describe("proxy", () => { ... })` in `apps/docs/test/i18n.test.ts`:

```ts
  const visit = (path: string, headers: Record<string, string>) =>
    proxy(new NextRequest(`http://localhost:3100${path}`, { headers }))

  test("a first visit from Vietnam opens the Vietnamese home page", () => {
    const res = visit("/", { "x-vercel-ip-country": "VN", "accept-language": "en-US,en;q=0.9" })
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost:3100/vi")
    expect(res.headers.get("vary")).toBe("Cookie, Accept-Language")
  })

  test("a browser that asks for Vietnamese first opens Vietnamese from anywhere", () => {
    for (const value of ["vi", "vi-VN,vi;q=0.9,en;q=0.8", "VI-vn"]) {
      const res = visit("/", { "x-vercel-ip-country": "DE", "accept-language": value })
      expect(res.headers.get("location"), value).toBe("http://localhost:3100/vi")
    }
  })

  test("everyone else gets English at the root, with the same Vary", () => {
    for (const headers of [{ "x-vercel-ip-country": "US", "accept-language": "en-US" }, {}, { "accept-language": "fr-FR,vi;q=0.5" }]) {
      const res = visit("/", headers)
      expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
      expect(res.headers.get("vary")).toBe("Cookie, Accept-Language")
    }
  })

  test("a saved choice beats the region and the browser", () => {
    const res = visit("/", { cookie: `${LANG_COOKIE}=en`, "x-vercel-ip-country": "VN", "accept-language": "vi" })
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en")
  })

  test("deeper paths never switch language by region", () => {
    const res = visit("/docs/tokens", { "x-vercel-ip-country": "VN", "accept-language": "vi" })
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/en/docs/tokens")
    expect(res.headers.get("location")).toBeNull()
  })
```

- [ ] **Step 2: Run, verify they fail.** Run: `npm test -w @werewolf-ui/docs -- test/i18n.test.ts`. Expected: FAIL in "a first visit from Vietnam" (location is null) and the Vary tests.

- [ ] **Step 3: Implement.** In `apps/docs/proxy.ts`, change the import and replace the root-cookie block and the final rewrite:

```ts
import { NextResponse, type NextRequest } from "next/server"

import { LANG_COOKIE, defaultLang, type Lang } from "@/lib/i18n"

export const VARY_LANG = "Cookie, Accept-Language"

export function firstVisitLang(request: NextRequest): Lang {
  const saved = request.cookies.get(LANG_COOKIE)?.value
  if (saved === "vi" || saved === "en") return saved
  if (request.headers.get("x-vercel-ip-country")?.toUpperCase() === "VN") return "vi"
  const primary = request.headers.get("accept-language")?.split(",")[0]?.split(";")[0]?.trim().toLowerCase() ?? ""
  return primary === "vi" || primary.startsWith("vi-") ? "vi" : defaultLang
}
```

Replace

```ts
  if (pathname === "/" && request.cookies.get(LANG_COOKIE)?.value === "vi") {
    const url = request.nextUrl.clone()
    url.pathname = "/vi"
    return NextResponse.redirect(url)
  }
```

with

```ts
  if (pathname === "/") {
    const url = request.nextUrl.clone()
    const vietnamese = firstVisitLang(request) === "vi"
    url.pathname = vietnamese ? "/vi" : `/${defaultLang}`
    const res = vietnamese ? NextResponse.redirect(url, 307) : NextResponse.rewrite(url)
    res.headers.set("Vary", VARY_LANG)
    return res
  }
```

Keep the `/en` redirect, the `/vi` and `/pro` pass-throughs and the final rewrite for other paths unchanged.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/i18n.test.ts`. Expected: PASS, including the existing "the saved language only applies on the root".

- [ ] **Step 5: Commit.** `git commit -am "feat(docs): open Vietnamese on a first visit from Vietnam or a Vietnamese browser"`

---

### Task 2: Pro zone helpers and account loader

**Files:**

- Create: `apps/docs/lib/pro-zone.ts`, `apps/docs/lib/pro-account.ts`, `apps/docs/lib/site-links.ts`
- Test: `apps/docs/test/pro-account.test.ts`

**Interfaces:**

- Produces (`lib/pro-zone.ts`): `PRO_EFFECTS_CSS`, `PRO_EFFECTS_JS`, `PRO_SESSION_URL`, `PRO_ACCESS_URL`, `PRO_SIGN_OUT_URL` (strings); `proZoneEnabled(env?): boolean`; `proAccountsEnabled(env?): boolean`; `proHref(lang: Lang, path: string): string`; `proLoginHref(lang: Lang, next: string): string`; `publicPath(pathname: string): string`.
- Produces (`lib/pro-account.ts`): `type ProAccount`; `type Fetcher`; `loadProAccount(fetcher?): Promise<ProAccount>`; `signOutOfPro(fetcher?): Promise<void>`; `initials(email: string): string`.
- Produces (`lib/site-links.ts`): `GITHUB_REPO`, `GITHUB_URL`, `NPM_URL`, `LICENSE_URL`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/pro-account.test.ts`:

```ts
import { describe, expect, test, vi } from "vitest"

import { initials, loadProAccount, signOutOfPro, type Fetcher } from "@/lib/pro-account"
import { proAccountsEnabled, proHref, proLoginHref, proZoneEnabled, publicPath } from "@/lib/pro-zone"

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe("Pro zone", () => {
  test("the zone and accounts switch on only with their variables", () => {
    expect(proZoneEnabled({})).toBe(false)
    expect(proZoneEnabled({ WEREWOLF_PRO_ORIGIN: "https://pro.example" })).toBe(true)
    expect(proAccountsEnabled({ NEXT_PUBLIC_PRO_ACCOUNTS: "1" })).toBe(false)
    expect(proAccountsEnabled({ WEREWOLF_PRO_ORIGIN: "https://pro.example", NEXT_PUBLIC_PRO_ACCOUNTS: "1" })).toBe(true)
  })

  test("hrefs follow the Pro base path and language", () => {
    expect(proHref("en", "/account")).toBe("/pro/account")
    expect(proHref("vi", "/account")).toBe("/pro/vi/account")
    expect(proHref("en", "/")).toBe("/pro")
  })

  test("the login link returns to the current page and never to another origin", () => {
    expect(proLoginHref("en", "/docs/tokens")).toBe("/pro/login?next=%2Fdocs%2Ftokens")
    expect(proLoginHref("vi", "/vi")).toBe("/pro/vi/login?next=%2Fvi")
    expect(proLoginHref("en", "//evil.example")).toBe("/pro/login?next=%2F")
    expect(proLoginHref("en", "https://evil.example")).toBe("/pro/login?next=%2F")
  })

  test("publicPath drops the internal /en prefix", () => {
    expect(publicPath("/en/docs/tokens")).toBe("/docs/tokens")
    expect(publicPath("/en")).toBe("/")
    expect(publicPath("/vi/components")).toBe("/vi/components")
  })
})

describe("Pro account", () => {
  test("signed out when the session is null", async () => {
    const fetcher = vi.fn<Fetcher>(async () => json(null))
    expect(await loadProAccount(fetcher)).toEqual({ status: "signed-out" })
    expect(fetcher).toHaveBeenCalledWith("/pro/api/auth/get-session", { credentials: "same-origin", cache: "no-store" })
  })

  test("signed in with access from the access endpoint", async () => {
    const fetcher = vi.fn<Fetcher>(async (url) =>
      url === "/pro/api/access" ? json({ access: true }) : json({ user: { email: "ada@example.com" } }),
    )
    expect(await loadProAccount(fetcher)).toEqual({ status: "signed-in", email: "ada@example.com", access: true })
  })

  test("access errors mean no access, not signed out", async () => {
    const fetcher = vi.fn<Fetcher>(async (url) =>
      url === "/pro/api/access" ? json({ error: "unavailable" }, 503) : json({ user: { email: "ada@example.com" } }),
    )
    expect(await loadProAccount(fetcher)).toEqual({ status: "signed-in", email: "ada@example.com", access: false })
  })

  test("a missing zone or a network error turns the slot off", async () => {
    expect(await loadProAccount(async () => json({ error: "not-found" }, 404))).toEqual({ status: "off" })
    expect(await loadProAccount(async () => Promise.reject(new TypeError("offline")))).toEqual({ status: "off" })
  })

  test("sign out posts to the Pro auth route", async () => {
    const fetcher = vi.fn<Fetcher>(async () => json({ success: true }))
    await signOutOfPro(fetcher)
    expect(fetcher).toHaveBeenCalledWith("/pro/api/auth/sign-out", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: "{}",
    })
  })

  test("initials take the first letter of the email", () => {
    expect(initials("ada@example.com")).toBe("A")
    expect(initials("  ")).toBe("?")
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/pro-account.test.ts`. Expected: FAIL with "Failed to resolve import "@/lib/pro-account"".

- [ ] **Step 3: Implement.** Create `apps/docs/lib/pro-zone.ts`:

```ts
import { proPath, type Lang } from "@/lib/i18n"

type Env = Record<string, string | undefined>

export const PRO_EFFECTS_CSS = "/pro/effects.css"
export const PRO_EFFECTS_JS = "/pro/effects.js"
export const PRO_SESSION_URL = "/pro/api/auth/get-session"
export const PRO_ACCESS_URL = "/pro/api/access"
export const PRO_SIGN_OUT_URL = "/pro/api/auth/sign-out"

export const proZoneEnabled = (env: Env = process.env) => Boolean(env.WEREWOLF_PRO_ORIGIN)

export const proAccountsEnabled = (env: Env = process.env) => proZoneEnabled(env) && env.NEXT_PUBLIC_PRO_ACCOUNTS === "1"

export const proHref = (lang: Lang, path: string) => `${proPath(lang)}${path === "/" ? "" : path}`

export function proLoginHref(lang: Lang, next: string) {
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/"
  return `${proHref(lang, "/login")}?next=${encodeURIComponent(safe)}`
}

export const publicPath = (pathname: string) => pathname.replace(/^\/en(?=\/|$)/, "") || "/"
```

Create `apps/docs/lib/pro-account.ts`:

```ts
import { PRO_ACCESS_URL, PRO_SESSION_URL, PRO_SIGN_OUT_URL } from "@/lib/pro-zone"

export type ProAccount =
  | { status: "loading" }
  | { status: "off" }
  | { status: "signed-out" }
  | { status: "signed-in"; email: string; access: boolean }

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

const read: RequestInit = { credentials: "same-origin", cache: "no-store" }
const browserFetch: Fetcher = (input, init) => fetch(input, init)

export async function loadProAccount(fetcher: Fetcher = browserFetch): Promise<ProAccount> {
  try {
    const session = await fetcher(PRO_SESSION_URL, read)
    if (!session.ok) return { status: "off" }
    const body = (await session.json()) as { user?: { email?: unknown } } | null
    const email = typeof body?.user?.email === "string" ? body.user.email : ""
    if (!email) return { status: "signed-out" }
    return { status: "signed-in", email, access: await loadAccess(fetcher) }
  } catch {
    return { status: "off" }
  }
}

async function loadAccess(fetcher: Fetcher) {
  try {
    const res = await fetcher(PRO_ACCESS_URL, read)
    if (!res.ok) return false
    return ((await res.json()) as { access?: unknown }).access === true
  } catch {
    return false
  }
}

export async function signOutOfPro(fetcher: Fetcher = browserFetch) {
  await fetcher(PRO_SIGN_OUT_URL, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: "{}",
  })
}

export const initials = (email: string) => (email.trim()[0] ?? "?").toUpperCase()
```

Create `apps/docs/lib/site-links.ts`:

```ts
export const GITHUB_REPO = "joeynguyen1412/werewolf-ui"
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`
export const NPM_URL = "https://www.npmjs.com/package/werewolf-ui"
```

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/pro-account.test.ts`. Expected: PASS (10 tests).

- [ ] **Step 5: Commit.** `git add apps/docs/lib apps/docs/test/pro-account.test.ts && git commit -m "feat(docs): read the Pro session over same-origin HTTP"`

---

### Task 3: Search moves from the docs sidebar to the header

**Files:**

- Create: `apps/docs/components/header-search.tsx`
- Modify: `apps/docs/components/docs-sidebar.tsx` (remove the search prop, trigger, shortcut and palette), `apps/docs/app/[lang]/(docs)/layout.tsx` (drop `search={dict.search}`), `apps/docs/lib/dictionaries/en.ts`, `vi.ts` (`search` strings)
- Delete: `apps/docs/test/sidebar-search.test.tsx`
- Test: `apps/docs/test/header-search.test.tsx`; update `apps/docs/test/header-controls.test.tsx` and `apps/docs/test/sidebar.test.tsx` where they pass `search=` to `DocsShell`

**Interfaces:**

- Consumes: `SearchPalette`, `SearchPaletteGroup` from `components/search-palette.tsx` (unchanged).
- Produces: `HeaderSearch({ groups: SearchPaletteGroup[]; labels: Dictionary["search"] })`, root element `data-slot="header-search"`. `searchGroups(lang: Lang, dict: Dictionary): SearchPaletteGroup[]` exported from `header-search.tsx`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/header-search.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { HeaderSearch, searchGroups } from "@/components/header-search"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const push = vi.fn()
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push }) }))

const en = getDictionary("en")

describe("header search", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => {}
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(async () => {
    push.mockClear()
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => root.render(<HeaderSearch groups={searchGroups("en", en)} labels={en.search} />))
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  const trigger = () => container.querySelector<HTMLButtonElement>('[data-slot="header-search"]')!

  test("the trigger names the search and opens a dialog only when used", () => {
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog")
    expect(trigger().getAttribute("aria-label")).toBe("Search docs")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  test("the palette lists docs pages and every component category", async () => {
    await act(async () => trigger().click())
    const panel = document.querySelector('[role="dialog"]')!
    const labels = [...panel.querySelectorAll('[role="group"]')].map((group) => group.getAttribute("aria-label"))
    const expected = [...navFor("en", en), ...navFor("en", en, "components")].map((group) => group.label)
    expect(labels).toEqual(expected)
    expect(panel.textContent).toContain("Installation")
    expect(panel.textContent).toContain("Button")
  })

  test("Cmd+K opens it from anywhere but a text field", async () => {
    const field = document.createElement("input")
    document.body.append(field)
    await act(async () => field.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true })))
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true })))
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })

  test("picking a result closes the dialog and navigates", async () => {
    await act(async () => trigger().click())
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((item) => item.textContent === "Button")!
    await act(async () => option.click())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(push).toHaveBeenCalledWith("/components/button")
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/header-search.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/header-search"".

- [ ] **Step 3: Implement.** Create `apps/docs/components/header-search.tsx`:

```tsx
"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { IconSearch } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { Kbd } from "@/registry/werewolf/ui/kbd"
import type { Dictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { navFor } from "@/lib/nav"
import { SearchPalette, type SearchPaletteGroup } from "@/components/search-palette"

export function searchGroups(lang: Lang, dict: Dictionary): SearchPaletteGroup[] {
  return [...navFor(lang, dict), ...navFor(lang, dict, "components")].map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({ title: item.title, href: item.href })),
  }))
}

export function HeaderSearch({ groups, labels }: { groups: SearchPaletteGroup[]; labels: Dictionary["search"] }) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
      const target = event.target
      if (target instanceof HTMLElement || target instanceof SVGElement) {
        const field = target.closest("input, textarea, select, [contenteditable]")
        if (field && !(field.getAttribute("role") === "combobox" && field.closest('[data-slot="command"]'))) return
      }
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <>
      <Button
        data-slot="header-search"
        variant="secondary"
        size="md"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={labels.title}
        className="justify-between gap-sm font-regular text-text-secondary max-md:size-element-md max-md:px-0 md:w-56"
      >
        <span className="flex min-w-0 items-center gap-sm">
          <IconSearch size={16} aria-hidden />
          <span className="hidden md:inline">{labels.trigger}</span>
        </span>
        <Kbd size="sm" className="hidden lg:inline-flex">⌘K</Kbd>
      </Button>
      <SearchPalette
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        labels={labels}
        onSelect={(href) => {
          setOpen(false)
          router.push(href)
        }}
      />
    </>
  )
}
```

In `apps/docs/components/docs-sidebar.tsx`: remove the `search` prop and its type entry, the `searchOpen` state, the `useRouter` call, the keydown effect, `openSearch`, `goTo`, the `<SearchPalette ... />` element, the `searchTrigger` prop of `DocsSidebar` and its `SidebarHeader`, the `ComponentSearchButton` function, and the now unused imports (`useRouter`, `IconSearch`, `Kbd`, `Button`, `SearchPalette`, `SidebarHeader`, `Dictionary`).

In `apps/docs/app/[lang]/(docs)/layout.tsx`: delete the line `search={dict.search}`.

In `apps/docs/lib/dictionaries/en.ts`, set the `search` values:

```ts
  search: {
    trigger: "Search docs…",
    title: "Search docs",
    description: "Type a page or component name and press Enter to open it.",
    placeholder: "Search docs…",
    empty: "Nothing found.",
```

and in `vi.ts`:

```ts
  search: {
    trigger: "Tìm trong docs…",
    title: "Tìm trong docs",
    description: "Gõ tên trang hoặc component rồi nhấn Enter để mở.",
    placeholder: "Tìm trong docs…",
    empty: "Không tìm thấy gì.",
```

Keep the remaining `search` keys.

Delete `apps/docs/test/sidebar-search.test.tsx`. In `apps/docs/test/header-controls.test.tsx` and `apps/docs/test/sidebar.test.tsx`, remove every `search={en.search}` and `search={vi_.search}` passed to `DocsShell` (`rg -n "search=\{" apps/docs/test` lists them).

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/header-search.test.tsx test/header-controls.test.tsx test/sidebar.test.tsx` then `npm run typecheck -w @werewolf-ui/docs`. Expected: PASS and no type errors. ("there is no search box yet" in header-controls still passes here; Task 7 replaces it.)

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): one search for docs and components, opened from the header"`

---

### Task 4: Theme and language in the sidebar footer

**Files:**

- Create: `apps/docs/components/prefs-row.tsx`
- Modify: `apps/docs/components/theme-panel.tsx` (trigger variants), `apps/docs/components/docs-sidebar.tsx` (`footer` prop), `apps/docs/app/[lang]/(docs)/layout.tsx`, `apps/docs/lib/dictionaries/en.ts`, `vi.ts` (`theme.customize`)
- Test: `apps/docs/test/prefs-row.test.tsx`

**Interfaces:**

- Consumes: `ThemeSwitch`, `LanguageSwitch`, `ThemePanel` (existing).
- Produces: `PrefsRow({ lang: Lang; dict: Pick<Dictionary, "theme" | "accent" | "header">; className?: string })` with root `data-slot="prefs-row"`. `ThemePanel` gains `trigger?: "button" | "icon" | "text"` (default `"button"`, today's look). `DocsShell` gains `footer?: React.ReactNode`, rendered in `SidebarFooter`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/prefs-row.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { DocsShell } from "@/components/docs-sidebar"
import { PrefsRow } from "@/components/prefs-row"
import { ThemePanel } from "@/components/theme-panel"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/tokens", useRouter: () => ({ push() {} }) }))

const en = getDictionary("en")

describe("preferences row", () => {
  test("mode, theme panel, then language", () => {
    const out = renderToStaticMarkup(<PrefsRow lang="en" dict={en} />)
    const order = ['aria-label="Mode"', 'aria-label="Theme"', 'aria-label="Language"'].map((s) => out.indexOf(s))
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  test("the theme trigger has an icon-only and a text variant", () => {
    const icon = renderToStaticMarkup(<ThemePanel dict={en} trigger="icon" />)
    expect(icon).toContain('aria-label="Theme"')
    expect(icon).not.toContain(">Theme<")
    const text = renderToStaticMarkup(<ThemePanel dict={en} trigger="text" />)
    expect(text).toContain(">Customize<")
    expect(text).not.toContain('aria-label="Theme"')
  })

  test("the docs sidebar shows the row in its footer", () => {
    const out = renderToStaticMarkup(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        copyPage={null}
        footer={<PrefsRow lang="en" dict={en} />}
      >
        <p>Page</p>
      </DocsShell>,
    )
    expect(out).toMatch(/data-slot="sidebar-footer"[\s\S]*data-slot="prefs-row"/)
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/prefs-row.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/prefs-row"".

- [ ] **Step 3: Implement.** Create `apps/docs/components/prefs-row.tsx`:

```tsx
"use client"

import { cn } from "@/registry/werewolf/lib/utils"
import type { Dictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { LanguageSwitch } from "./language-switch"
import { ThemePanel } from "./theme-panel"
import { ThemeSwitch } from "./theme-switch"

export function PrefsRow({
  lang,
  dict,
  className,
}: {
  lang: Lang
  dict: Pick<Dictionary, "theme" | "accent" | "header">
  className?: string
}) {
  return (
    <div data-slot="prefs-row" className={cn("flex flex-wrap items-center gap-sm", className)}>
      <ThemeSwitch dict={dict.header} />
      <ThemePanel dict={dict} trigger="icon" />
      <LanguageSwitch lang={lang} dict={dict.header} />
    </div>
  )
}
```

In `apps/docs/components/theme-panel.tsx`, change the signature and the trigger:

```tsx
export function ThemePanel({
  dict,
  trigger = "button",
}: {
  dict: Pick<Dictionary, "theme" | "accent" | "header">
  trigger?: "button" | "icon" | "text"
}) {
```

```tsx
      <SheetTrigger asChild>
        <Button
          variant="secondary"
          size="md"
          iconOnly={trigger === "icon"}
          aria-label={trigger === "text" ? undefined : t.trigger}
        >
          <IconPalette size={16} aria-hidden />
          {trigger === "button" && <span className="hidden sm:inline">{t.trigger}</span>}
          {trigger === "text" && <span>{t.customize}</span>}
        </Button>
      </SheetTrigger>
```

Add to the `theme` dictionary: `customize: "Customize",` in `en.ts` and `customize: "Tùy chỉnh",` in `vi.ts`.

In `apps/docs/components/docs-sidebar.tsx`: add `footer?: React.ReactNode` to the `DocsShell` props and destructuring, pass `footer={footer}` to `DocsSidebar`, give `DocsSidebar` a `footer?: React.ReactNode` prop, import `SidebarFooter` from `@/registry/werewolf/ui/sidebar`, and render after `</SidebarContent>`:

```tsx
      {footer && <SidebarFooter>{footer}</SidebarFooter>}
```

In `apps/docs/app/[lang]/(docs)/layout.tsx`, import `PrefsRow` and pass `footer={<PrefsRow lang={lang} dict={dict} />}` to `DocsShell`.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/prefs-row.test.tsx test/header-controls.test.tsx`. Expected: PASS.

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): mode, theme and language in the docs sidebar footer"`

---

### Task 5: Account slot

**Files:**

- Create: `apps/docs/components/account-slot.tsx`
- Modify: `apps/docs/lib/dictionaries/en.ts`, `vi.ts` (new `account` group)
- Test: `apps/docs/test/account-slot.test.tsx`

**Interfaces:**

- Consumes: `loadProAccount`, `signOutOfPro`, `initials`, `ProAccount` (Task 2); `proHref`, `proLoginHref`, `publicPath` (Task 2); `proPath` from `lib/i18n`.
- Produces: `AccountSlot({ lang: Lang; enabled: boolean; dict: Dictionary["account"] })`; every rendered root carries `data-slot="account-slot"`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/account-slot.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { AccountSlot } from "@/components/account-slot"
import { getDictionary } from "@/lib/dictionaries"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock("next/navigation", () => ({ usePathname: () => "/en/docs/tokens" }))

const en = getDictionary("en")
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe("account slot", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const mount = (enabled: boolean) => act(async () => root.render(<AccountSlot lang="en" enabled={enabled} dict={en.account} />))

  test("off: renders nothing and asks nothing", async () => {
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    await mount(false)
    expect(container.innerHTML).toBe("")
    expect(fetcher).not.toHaveBeenCalled()
  })

  test("while loading it reserves its place", () => {
    const out = renderToStaticMarkup(<AccountSlot lang="en" enabled dict={en.account} />)
    expect(out).toMatch(/<span[^>]*data-slot="account-slot"[^>]*aria-hidden="true"/)
  })

  test("signed out: a Sign in link that comes back to this page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(null)))
    await mount(true)
    const link = container.querySelector<HTMLAnchorElement>('a[data-slot="account-slot"]')!
    expect(link.textContent).toBe("Sign in")
    expect(link.getAttribute("href")).toBe("/pro/login?next=%2Fdocs%2Ftokens")
  })

  test("signed in: an avatar button named for the account", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => (url === "/pro/api/access" ? json({ access: true }) : json({ user: { email: "ada@example.com" } }))),
    )
    await mount(true)
    const button = container.querySelector<HTMLButtonElement>('button[data-slot="account-slot"]')!
    expect(button.getAttribute("aria-label")).toBe("Account menu for ada@example.com")
    expect(button.textContent).toBe("A")
  })

  test("a failing zone hides the slot", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: "unavailable" }, 503)))
    await mount(true)
    expect(container.querySelector('[data-slot="account-slot"]')).toBeNull()
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/account-slot.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/account-slot"".

- [ ] **Step 3: Implement.** Add to `en.ts` (top level, after `header`):

```ts
  account: {
    signIn: "Sign in",
    account: "Account",
    library: "Pro library",
    signOut: "Sign out",
    menuFor: "Account menu for {email}",
  },
```

and to `vi.ts`:

```ts
  account: {
    signIn: "Đăng nhập",
    account: "Tài khoản",
    library: "Thư viện Pro",
    signOut: "Đăng xuất",
    menuFor: "Menu tài khoản của {email}",
  },
```

Create `apps/docs/components/account-slot.tsx`:

```tsx
"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { IconLayoutDashboard, IconLogout, IconUser, IconUserCircle } from "@tabler/icons-react"

import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Button } from "@/registry/werewolf/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/werewolf/ui/dropdown-menu"
import { format, type Dictionary } from "@/lib/dictionaries"
import { proPath, type Lang } from "@/lib/i18n"
import { initials, loadProAccount, signOutOfPro, type ProAccount } from "@/lib/pro-account"
import { proHref, proLoginHref, publicPath } from "@/lib/pro-zone"

function useProAccount(enabled: boolean): ProAccount {
  const [account, setAccount] = React.useState<ProAccount>(enabled ? { status: "loading" } : { status: "off" })
  React.useEffect(() => {
    if (!enabled) return
    let live = true
    void loadProAccount().then((next) => {
      if (live) setAccount(next)
    })
    return () => {
      live = false
    }
  }, [enabled])
  return account
}

export function AccountSlot({ lang, enabled, dict }: { lang: Lang; enabled: boolean; dict: Dictionary["account"] }) {
  const account = useProAccount(enabled)
  const pathname = publicPath(usePathname() ?? "/")

  if (account.status === "off") return null
  if (account.status === "loading")
    return <span data-slot="account-slot" aria-hidden="true" className="inline-block h-element-md w-20" />
  if (account.status === "signed-out")
    return (
      <Button asChild variant="ghost" size="md">
        <a data-slot="account-slot" href={proLoginHref(lang, pathname)}>
          <IconUser size={16} aria-hidden />
          {dict.signIn}
        </a>
      </Button>
    )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button data-slot="account-slot" variant="ghost" size="md" iconOnly aria-label={format(dict.menuFor, { email: account.email })}>
          <Avatar size="sm" alt="">{initials(account.email)}</Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="max-w-64 truncate">{account.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={proHref(lang, "/account")}>
            <IconUserCircle size={16} aria-hidden />
            {dict.account}
          </a>
        </DropdownMenuItem>
        {account.access && (
          <DropdownMenuItem asChild>
            <a href={proPath(lang)}>
              <IconLayoutDashboard size={16} aria-hidden />
              {dict.library}
            </a>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          leadingIcon={<IconLogout size={16} aria-hidden />}
          onSelect={() => {
            void signOutOfPro()
              .catch(() => {})
              .finally(() => window.location.reload())
          }}
        >
          {dict.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

If `DropdownMenuItem` has no `leadingIcon` prop in this repository's registry (`rg -n "leadingIcon" registry/werewolf/ui/dropdown-menu.tsx`), put the icon inside the item as the first child instead, like the Account item.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/account-slot.test.tsx` and `npm run typecheck -w @werewolf-ui/docs`. Expected: PASS (5 tests), no type errors.

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): Sign in and account menu from the Pro session"`

---

### Task 6: Pre-sale bar and GitHub link

**Files:**

- Create: `apps/docs/lib/github-stars.ts`, `apps/docs/components/github-link.tsx`, `apps/docs/components/presale-bar.tsx`
- Modify: `apps/docs/lib/site-prefs.ts` (`prefsScript`, `applyStoredPrefs`), `en.ts`, `vi.ts` (`header.github`, `header.githubStars`, `presale`)
- Test: `apps/docs/test/site-chrome.test.tsx`

**Interfaces:**

- Consumes: `GITHUB_REPO`, `GITHUB_URL` (Task 2); `Fetcher` (Task 2); `proPath`.
- Produces: `githubStars(fetcher?): Promise<number | null>`; `formatStars(lang: Lang, count: number): string`; `GithubLink({ lang; stars: number | null; dict: Dictionary["header"] })`; `PresaleBar({ lang; dict: Dictionary["presale"] })` with root `data-slot="presale-bar"`; `PRESALE_KEY = "werewolf-presale-dismissed"`, `PRESALE_VERSION = "2026-10-21"` (from `presale-bar.tsx`).

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/site-chrome.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { GithubLink } from "@/components/github-link"
import { PRESALE_KEY, PRESALE_VERSION, PresaleBar } from "@/components/presale-bar"
import { getDictionary } from "@/lib/dictionaries"
import { formatStars, githubStars } from "@/lib/github-stars"
import { prefsScript } from "@/lib/site-prefs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const en = getDictionary("en")

describe("GitHub stars", () => {
  test("reads stargazers_count and revalidates hourly", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ stargazers_count: 1234 })))
    expect(await githubStars(fetcher)).toBe(1234)
    expect(fetcher).toHaveBeenCalledWith("https://api.github.com/repos/joeynguyen1412/werewolf-ui", {
      headers: { accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    })
  })

  test("any failure gives no count", async () => {
    expect(await githubStars(async () => new Response("", { status: 403 }))).toBeNull()
    expect(await githubStars(async () => new Response(JSON.stringify({})))).toBeNull()
    expect(await githubStars(async () => Promise.reject(new Error("offline")))).toBeNull()
  })

  test("the link shows a compact count, or only the icon", () => {
    expect(formatStars("en", 1234)).toBe("1.2K")
    const withCount = renderToStaticMarkup(<GithubLink lang="en" stars={1234} dict={en.header} />)
    expect(withCount).toContain('aria-label="GitHub, 1.2K stars"')
    expect(withCount).toContain(">1.2K<")
    const without = renderToStaticMarkup(<GithubLink lang="en" stars={null} dict={en.header} />)
    expect(without).toContain('aria-label="GitHub"')
    expect(without).toContain('href="https://github.com/joeynguyen1412/werewolf-ui"')
  })
})

describe("pre-sale bar", () => {
  test("links to Pro in the reader's language and hides once dismissed", () => {
    expect(renderToStaticMarkup(<PresaleBar lang="en" dict={en.presale} />)).toContain('href="/pro"')
    const vi_ = renderToStaticMarkup(<PresaleBar lang="vi" dict={getDictionary("vi").presale} />)
    expect(vi_).toContain('href="/pro/vi"')
    expect(vi_).toContain(`[[data-presale-dismissed=&#x27;${PRESALE_VERSION}&#x27;]_&amp;]:hidden`)
  })

  test("dismissing saves the version and marks the page", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<PresaleBar lang="en" dict={en.presale} />))
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!.click())
    expect(localStorage.getItem(PRESALE_KEY)).toBe(PRESALE_VERSION)
    expect(document.documentElement.getAttribute("data-presale-dismissed")).toBe(PRESALE_VERSION)
    expect(container.querySelector('[data-slot="presale-bar"]')).toBeNull()
    await act(async () => root.unmount())
  })

  test("the head script restores the dismissal before paint", () => {
    expect(prefsScript).toContain(`localStorage.getItem("${PRESALE_KEY}")`)
    expect(prefsScript).toContain("data-presale-dismissed")
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/site-chrome.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/github-link"".

- [ ] **Step 3: Implement.** Dictionary additions, `en.ts` `header`: `github: "GitHub",` and `githubStars: "GitHub, {count} stars",`; top level:

```ts
  presale: {
    text: "Pro pre-sale is open. Installation opens January 2027.",
    link: "See Pro",
    dismiss: "Dismiss",
  },
```

`vi.ts` `header`: `github: "GitHub",` and `githubStars: "GitHub, {count} sao",`; top level:

```ts
  presale: {
    text: "Pro đang mở bán trước. Cài đặt mở từ tháng 1/2027.",
    link: "Xem Pro",
    dismiss: "Đóng",
  },
```

Create `apps/docs/lib/github-stars.ts`:

```ts
import type { Lang } from "@/lib/i18n"
import type { Fetcher } from "@/lib/pro-account"
import { GITHUB_REPO } from "@/lib/site-links"

const serverFetch: Fetcher = (input, init) => fetch(input, init)

export async function githubStars(fetcher: Fetcher = serverFetch): Promise<number | null> {
  try {
    const res = await fetcher(`https://api.github.com/repos/${GITHUB_REPO}`, {
      headers: { accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    } as RequestInit)
    if (!res.ok) return null
    const count = ((await res.json()) as { stargazers_count?: unknown }).stargazers_count
    return typeof count === "number" && Number.isFinite(count) ? count : null
  } catch {
    return null
  }
}

export const formatStars = (lang: Lang, count: number) =>
  new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(count)
```

Create `apps/docs/components/github-link.tsx`:

```tsx
import { IconBrandGithub } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { format, type Dictionary } from "@/lib/dictionaries"
import { formatStars } from "@/lib/github-stars"
import type { Lang } from "@/lib/i18n"
import { GITHUB_URL } from "@/lib/site-links"

export function GithubLink({ lang, stars, dict }: { lang: Lang; stars: number | null; dict: Dictionary["header"] }) {
  const count = stars == null ? null : formatStars(lang, stars)
  return (
    <Button asChild variant="ghost" size="md" iconOnly={count == null} className="hidden md:inline-flex">
      <a href={GITHUB_URL} aria-label={count == null ? dict.github : format(dict.githubStars, { count })}>
        <IconBrandGithub size={16} aria-hidden />
        {count != null && <span className="tabular-nums">{count}</span>}
      </a>
    </Button>
  )
}
```

Create `apps/docs/components/presale-bar.tsx`:

```tsx
"use client"

import * as React from "react"
import { IconX } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import type { Dictionary } from "@/lib/dictionaries"
import { proPath, writeLangCookie, type Lang } from "@/lib/i18n"

export const PRESALE_KEY = "werewolf-presale-dismissed"
export const PRESALE_VERSION = "2026-10-21"

export function PresaleBar({ lang, dict }: { lang: Lang; dict: Dictionary["presale"] }) {
  const [dismissed, setDismissed] = React.useState(false)
  if (dismissed) return null
  return (
    <div
      data-slot="presale-bar"
      className="[[data-presale-dismissed='2026-10-21']_&]:hidden border-b border-border bg-background-surface pl-safe-left pr-safe-right"
    >
      <div className="flex items-center justify-center gap-sm px-md py-xs text-sm text-text-secondary">
        <p>
          {dict.text}{" "}
          <a
            href={proPath(lang)}
            onClick={() => writeLangCookie(lang)}
            className="rounded-inner font-medium text-text-primary underline-offset-4 outline-hidden hover:underline focus-visible:focus-ring"
          >
            {dict.link}
          </a>
        </p>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={dict.dismiss}
          onClick={() => {
            localStorage.setItem(PRESALE_KEY, PRESALE_VERSION)
            document.documentElement.setAttribute("data-presale-dismissed", PRESALE_VERSION)
            setDismissed(true)
          }}
        >
          <IconX size={16} aria-hidden />
        </Button>
      </div>
    </div>
  )
}
```

When `PRESALE_VERSION` changes, change the literal in the class with it (the class must stay a static string for Tailwind to see it; the test checks both match).

In `apps/docs/lib/site-prefs.ts`, insert before the final `})()` of `prefsScript` (inside the outer function, after the existing `try{...}catch(e){...}`):

```ts
;try{var d=localStorage.getItem("werewolf-presale-dismissed");if(d)document.documentElement.setAttribute("data-presale-dismissed",d)}catch(e){}
```

so the string ends with `...catch(e){document.documentElement.setAttribute("data-theme","dark")};try{var d=localStorage.getItem("werewolf-presale-dismissed");if(d)document.documentElement.setAttribute("data-presale-dismissed",d)}catch(e){}})()`. In `applyStoredPrefs`, after the theme lines inside its `try`, add:

```ts
    const dismissed = localStorage.getItem("werewolf-presale-dismissed")
    if (dismissed) document.documentElement.setAttribute("data-presale-dismissed", dismissed)
```

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/site-chrome.test.tsx test/header-controls.test.tsx`. Expected: PASS.

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): pre-sale bar and GitHub link with a live star count"`

---

### Task 7: The shared header

**Files:**

- Modify: `apps/docs/components/site-header.tsx`, `site-nav.tsx`, `site-header-frame.tsx`, `mobile-menu.tsx`, `apps/docs/app/[lang]/layout.tsx`
- Test: `apps/docs/test/header-controls.test.tsx` (replace `describe("SiteHeader markup")`, add overlay and pill tests)

**Interfaces:**

- Consumes: `HeaderSearch`, `searchGroups` (Task 3); `PrefsRow` (Task 4); `AccountSlot` (Task 5); `GithubLink`, `PresaleBar`, `githubStars` (Task 6); `proAccountsEnabled` (Task 2).
- Produces: `SiteHeader({ lang: Lang; searchGroups: SearchPaletteGroup[]; proAccounts?: boolean; stars?: number | null; account?: React.ReactNode; cta?: React.ReactNode })`. `siteLinks` no longer contains Features. `SiteHeaderFrame` sets `data-overlay` while transparent over the homepage hero.

- [ ] **Step 1: Write the failing tests.** In `apps/docs/test/header-controls.test.tsx`, add `import { searchGroups } from "@/components/header-search"` and replace the whole `describe("SiteHeader markup", ...)` block with:

```tsx
describe("SiteHeader markup", () => {
  const header = (lang: "en" | "vi" = "en", extra: { proAccounts?: boolean; stars?: number | null } = {}) =>
    renderToStaticMarkup(<SiteHeader lang={lang} searchGroups={searchGroups(lang, getDictionary(lang))} {...extra} />)

  test("wordmark, then Docs, Components and Pro; Features has left the header", () => {
    const out = header()
    const row = out.slice(out.indexOf('data-slot="site-header"'))
    const links = [...row.matchAll(/<a[^>]*href="(\/[^"]*)"[^>]*>(.*?)<\/a>/g)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, "")])
    expect(links.slice(0, 4)).toEqual([
      ["/", "werewolf-ui"],
      ["/docs/installation", "Docs"],
      ["/components", "Components"],
      ["/pro", "Pro"],
    ])
    expect(out).not.toContain('href="/features"')
  })

  test("search, GitHub and Get started follow; mode, theme and language are not in the header row", () => {
    const out = header()
    const order = ['data-slot="header-search"', 'href="https://github.com/joeynguyen1412/werewolf-ui"', ">Get started<"].map((s) =>
      out.indexOf(s),
    )
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    for (const label of ['aria-label="Mode"', 'aria-label="Theme"', 'aria-label="Language"']) expect(out).not.toContain(label)
  })

  test("the account slot appears only with Pro accounts on", () => {
    expect(header()).not.toContain('data-slot="account-slot"')
    expect(header("en", { proAccounts: true })).toMatch(/<span[^>]*data-slot="account-slot"/)
  })

  test("the pre-sale bar sits above the sticky header", () => {
    const out = header()
    expect(out.indexOf('data-slot="presale-bar"')).toBeGreaterThan(-1)
    expect(out.indexOf('data-slot="presale-bar"')).toBeLessThan(out.indexOf('data-slot="site-header"'))
  })

  test("Vietnamese links keep the /vi prefix and use the Vietnamese labels", () => {
    const out = header("vi")
    expect(out).toContain('href="/vi/docs/installation"')
    expect(out).toContain('href="/pro/vi"')
    expect(out).not.toContain('href="/vi/pro"')
    for (const label of ["Tài liệu", "Component", "Pro", "Cài vào dự án"]) expect(out).toContain(label)
  })

  test("the menu button shows below md and the section links from md", () => {
    const out = header()
    const tag = (re: RegExp) => out.match(re)?.[0] ?? ""
    expect(tag(/<button[^>]*aria-label="Open navigation"[^>]*>/)).toContain("md:hidden")
    expect(tag(/<nav[^>]*aria-label="Main"[^>]*>/)).toContain("hidden md:block")
  })

  test("the sticky header sits on z-sticky, uses the thin material and pads itself by the safe area", () => {
    const tag = header().match(/<header[^>]*>/)?.[0] ?? ""
    for (const c of ["sticky", "top-0", "z-sticky", "material-thin", "pt-safe-top", "pl-safe-left", "pr-safe-right"]) expect(tag).toContain(c)
    expect(tag).toContain('data-slot="site-header"')
  })
})
```

Inside `describe("header controls in the browser")`, add:

```tsx
  test("over the homepage hero the header is clear until the page scrolls", async () => {
    pathname = "/"
    await act(async () => root.render(<SiteHeaderFrame><p>row</p></SiteHeaderFrame>))
    const el = container.querySelector("header")!
    expect(el.hasAttribute("data-overlay")).toBe(true)
    expect(el.className).not.toContain("material-thin")
    Object.defineProperty(window, "scrollY", { value: 40, configurable: true })
    await act(async () => window.dispatchEvent(new Event("scroll")))
    expect(el.hasAttribute("data-overlay")).toBe(false)
    expect(el.className).toContain("material-thin")
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true })
  })

  test("one pill marks the current section", async () => {
    pathname = "/components/button"
    await act(async () => root.render(<SiteNav lang="en" dict={en.header} label="Main" />))
    expect(container.querySelectorAll('[data-slot="site-nav-pill"]')).toHaveLength(1)
    expect(container.querySelector('[aria-current="page"]')!.textContent).toBe("Components")
  })
```

and add `import { SiteHeaderFrame } from "@/components/site-header-frame"` at the top.

- [ ] **Step 2: Run, verify they fail.** Run: `npm test -w @werewolf-ui/docs -- test/header-controls.test.tsx`. Expected: FAIL in the new markup tests (Features still present, no `header-search`), overlay and pill tests.

- [ ] **Step 3: Implement.** Replace `apps/docs/components/site-header.tsx`:

```tsx
import type * as React from "react"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { AccountSlot } from "./account-slot"
import { GithubLink } from "./github-link"
import { HeaderSearch } from "./header-search"
import { LogoMark } from "./logo-mark"
import { MobileMenu } from "./mobile-menu"
import { PresaleBar } from "./presale-bar"
import type { SearchPaletteGroup } from "./search-palette"
import { SiteHeaderFrame } from "./site-header-frame"
import { SiteNav } from "./site-nav"

export type SiteHeaderProps = {
  lang: Lang
  searchGroups: SearchPaletteGroup[]
  proAccounts?: boolean
  stars?: number | null
  account?: React.ReactNode
  cta?: React.ReactNode
}

export function SiteHeader({ lang, searchGroups, proAccounts = false, stars = null, account, cta }: SiteHeaderProps) {
  const dict = getDictionary(lang)
  return (
    <>
      <PresaleBar lang={lang} dict={dict.presale} />
      <SiteHeaderFrame>
        <div className="flex min-h-14 items-center gap-md px-md py-sm md:px-xl">
          <MobileMenu lang={lang} dict={dict} />
          <Link
            href={localePath(lang, "/")}
            className="flex items-center gap-sm rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring"
          >
            <LogoMark />
            {dict.site.name}
          </Link>
          <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} className="hidden md:block" />
          <div className="ms-auto flex items-center gap-sm">
            <HeaderSearch groups={searchGroups} labels={dict.search} />
            <GithubLink lang={lang} stars={stars} dict={dict.header} />
            {account ?? <AccountSlot lang={lang} enabled={proAccounts} dict={dict.account} />}
            {cta ?? (
              <Button asChild size="md" variant="glossy" className="hidden sm:inline-flex">
                <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
              </Button>
            )}
          </div>
        </div>
      </SiteHeaderFrame>
    </>
  )
}
```

Replace `apps/docs/components/site-header-frame.tsx`:

```tsx
"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { parsePathname } from "@/lib/i18n"
import { publicPath } from "@/lib/pro-zone"

export function SiteHeaderFrame({ children }: { children: React.ReactNode }) {
  const header = React.useRef<HTMLElement>(null)
  const overlay = parsePathname(publicPath(usePathname() ?? "/")).path === "/"
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const element = header.current!
    const measure = () => {
      document.documentElement.style.setProperty("--site-header-height", `${element.getBoundingClientRect().height}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty("--site-header-height")
    }
  }, [])

  React.useEffect(() => {
    if (!overlay) return
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [overlay])

  const clear = overlay && !scrolled
  return (
    <header
      ref={header}
      data-slot="site-header"
      data-overlay={clear ? "" : undefined}
      className={cn(
        "sticky top-0 z-sticky border-b border-border pt-safe-top pl-safe-left pr-safe-right",
        "transition-[background-color,backdrop-filter] duration-medium ease-standard",
        !clear && "material-thin",
      )}
    >
      {children}
    </header>
  )
}
```

In `apps/docs/components/site-nav.tsx`: delete the Features entry from `siteLinks`, drop the `soon` field from the remaining entries and the `Badge` import and `{link.soon && ...}` render. Then change `SiteNav` to measure and draw one pill:

```tsx
export function SiteNav({ lang, dict, label, className, onNavigate }: { ... same props ... }) {
  const { path } = parsePathname(usePathname())
  const list = React.useRef<HTMLUListElement>(null)
  const [pill, setPill] = React.useState<{ x: number; width: number } | null>(null)

  React.useEffect(() => {
    const ul = list.current
    const active = ul?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!ul || !active) {
      setPill(null)
      return
    }
    const measure = () => setPill({ x: active.offsetLeft, width: active.offsetWidth })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ul)
    return () => observer.disconnect()
  }, [path])

  return (
    <nav aria-label={label} className={className}>
      <ul ref={list} className="relative flex flex-col gap-xs md:flex-row md:items-center">
        {pill && (
          <span
            aria-hidden
            data-slot="site-nav-pill"
            className="pointer-events-none absolute inset-y-0 start-0 hidden rounded-element bg-background-raised transition-[translate,width] duration-medium ease-standard motion-reduce:transition-none md:block"
            style={{ width: pill.width, translate: `${pill.x}px 0` }}
          />
        )}
        {siteLinks(lang, dict).map((link) => { ... existing li rendering, with className={cn(linkClassName, "relative")} on both <a> and <Link> ... })}
      </ul>
    </nav>
  )
}
```

Add `import * as React from "react"` at the top. Keep the per-link markup exactly as it is apart from the `relative` class and the removed badge.

In `apps/docs/components/mobile-menu.tsx`: change the trigger class `xl:hidden` to `md:hidden`, import `PrefsRow`, and render inside `SheetContent` after `SiteNav`:

```tsx
        <PrefsRow lang={lang} dict={dict} />
```

In `apps/docs/app/[lang]/layout.tsx`: import `searchGroups` from `@/components/header-search`, `githubStars` from `@/lib/github-stars` and `proAccountsEnabled` from `@/lib/pro-zone`; inside `RootLayout` add `const stars = await githubStars()`; and render

```tsx
            <SiteHeader lang={lang} searchGroups={searchGroups(lang, dict)} proAccounts={proAccountsEnabled()} stars={stars} />
```

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/header-controls.test.tsx test/sidebar.test.tsx` and `npm run typecheck -w @werewolf-ui/docs`. Expected: PASS. If an older test still expects `xl:hidden`, "FeaturesSoon" or `aria-label="Theme"` in the header row, it is one of the replaced assertions: delete it.

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): leaner shared header with search, account and one call to action"`

---

### Task 8: Site footer

**Files:**

- Create: `apps/docs/components/site-footer.tsx`
- Modify: `apps/docs/app/[lang]/layout.tsx`, `en.ts`, `vi.ts` (`footer`)
- Test: `apps/docs/test/site-footer.test.tsx`

**Interfaces:**

- Consumes: `PrefsRow` (Task 4), `GITHUB_URL`, `NPM_URL`, `LICENSE_URL` (Task 2), `proPath`, `proHref`.
- Produces: `SiteFooter({ lang: Lang })`, root `<footer data-slot="site-footer">`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/site-footer.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { SiteFooter } from "@/components/site-footer"

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {} }) }))

describe("site footer", () => {
  test("three link columns and the preferences row", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="en" />)
    expect(out).toContain('data-slot="site-footer"')
    for (const name of ["Product", "Resources", "Legal"]) expect(out).toContain(`aria-label="${name}"`)
    for (const href of [
      "/docs/installation",
      "/components",
      "/pro",
      "/features",
      "/llms.txt",
      "https://github.com/joeynguyen1412/werewolf-ui",
      "https://www.npmjs.com/package/werewolf-ui",
      "https://github.com/joeynguyen1412/werewolf-ui/blob/main/LICENSE",
      "/pro/pricing",
    ])
      expect(out, href).toContain(`href="${href}"`)
    expect(out).toContain('data-slot="prefs-row"')
  })

  test("Vietnamese keeps the prefixes", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="vi" />)
    for (const href of ["/vi/docs/installation", "/vi/components", "/pro/vi", "/vi/features", "/pro/vi/pricing"])
      expect(out, href).toContain(`href="${href}"`)
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/site-footer.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/site-footer"".

- [ ] **Step 3: Implement.** Dictionary, `en.ts` top level:

```ts
  footer: {
    tagline: "Design tokens, components and rules for AI coding agents.",
    product: "Product",
    resources: "Resources",
    legal: "Legal",
    license: "MIT license",
    proTerms: "Pro terms",
  },
```

`vi.ts`:

```ts
  footer: {
    tagline: "Token, component và rule cho AI coding agent.",
    product: "Sản phẩm",
    resources: "Tài nguyên",
    legal: "Pháp lý",
    license: "Giấy phép MIT",
    proTerms: "Điều khoản Pro",
  },
```

Create `apps/docs/components/site-footer.tsx`:

```tsx
import Link from "next/link"

import { getDictionary } from "@/lib/dictionaries"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/pro-zone"
import { GITHUB_URL, LICENSE_URL, NPM_URL } from "@/lib/site-links"
import { LogoMark } from "./logo-mark"
import { PrefsRow } from "./prefs-row"

type FooterLink = { label: string; href: string; internal: boolean }

const linkClassName =
  "rounded-inner text-sm text-text-secondary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

export function SiteFooter({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  const f = dict.footer
  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: f.product,
      links: [
        { label: dict.header.docs, href: localePath(lang, "/docs/installation"), internal: true },
        { label: dict.header.components, href: localePath(lang, "/components"), internal: true },
        { label: dict.header.pro, href: proPath(lang), internal: false },
        { label: dict.header.features, href: localePath(lang, "/features"), internal: true },
      ],
    },
    {
      title: f.resources,
      links: [
        { label: dict.nav.installation, href: localePath(lang, "/docs/installation"), internal: true },
        { label: "llms.txt", href: "/llms.txt", internal: false },
        { label: dict.header.github, href: GITHUB_URL, internal: false },
        { label: "npm", href: NPM_URL, internal: false },
      ],
    },
    {
      title: f.legal,
      links: [
        { label: f.license, href: LICENSE_URL, internal: false },
        { label: f.proTerms, href: proHref(lang, "/pricing"), internal: false },
      ],
    },
  ]
  return (
    <footer data-slot="site-footer" className="border-t border-border pl-safe-left pr-safe-right pb-safe-bottom">
      <div className="grid gap-xl px-md py-3xl md:grid-cols-4 md:px-xl">
        <div className="flex flex-col gap-md">
          <Link
            href={localePath(lang, "/")}
            className="flex items-center gap-sm self-start rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring"
          >
            <LogoMark />
            {dict.site.name}
          </Link>
          <p className="max-w-xs text-sm text-text-secondary">{f.tagline}</p>
          <PrefsRow lang={lang} dict={dict} />
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="flex flex-col gap-sm">
            <h2 className="text-sm font-medium text-text-primary">{column.title}</h2>
            <ul className="flex flex-col gap-xs">
              {column.links.map((link) => (
                <li key={link.href + link.label}>
                  {link.internal ? (
                    <Link href={link.href} className={linkClassName}>
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className={linkClassName}>
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}
```

If `pb-safe-bottom` is not a generated class (`rg -n "safe-bottom" dist/tokens/web/tailwind.css`), use `pb-[var(--spacing-safe-bottom)]`.

In `apps/docs/app/[lang]/layout.tsx`, import `SiteFooter` and render `<SiteFooter lang={lang} />` right after the `#content` div, inside `NavPendingProvider`.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/site-footer.test.tsx`. Expected: PASS (2 tests).

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): site footer with links, theme and language"`

---

### Task 9: Homepage copy model

**Files:**

- Modify: `apps/docs/lib/docs/home.ts` (replace the copy type, both languages and `homeDoc`), `apps/docs/lib/docs/all.ts` (the `homeDoc` call)
- Test: `apps/docs/test/home-copy.test.ts`

**Interfaces:**

- Produces: `type HomeCopy` (below); `homeCopy(lang): HomeCopy`; `h1Text(c: HomeCopy): string`; `AGENTS`, `type AgentId`; `promptFor(id: AgentId): string`; `INIT_COMMAND = "npx werewolf-ui@latest init"`; `worksWithEnabled(env?): boolean`; `PRO_SCREENS = ["activity", "business", "conversion", "operations"] as const`, `type ProScreen`; `homeDoc(lang: Lang, labels: { getStarted: string }): Doc`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/home-copy.test.ts`:

```ts
import { describe, expect, test } from "vitest"

import { docToMarkdown } from "@/lib/docs/markdown"
import { AGENTS, INIT_COMMAND, PRO_SCREENS, h1Text, homeCopy, homeDoc, promptFor, worksWithEnabled } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

describe("home copy", () => {
  test("the H1 is the plan's, with the shimmer phrase inside it", () => {
    expect(h1Text(homeCopy("en"))).toBe("Ship apps that look designed from the first prompt.")
    expect(homeCopy("en").h1.shimmer).toBe("designed")
    expect(h1Text(homeCopy("vi"))).toBe("Ship app nhìn như có designer, ngay từ prompt đầu tiên.")
  })

  test("the prompt names the picked agent and keeps the plan's instructions", () => {
    expect(AGENTS.map((a) => a.id)).toEqual(["cursor", "claude", "copilot", "windsurf", "gemini", "cline", "other"])
    const prompt = promptFor("claude")
    expect(prompt).toContain("`npx werewolf-ui@latest init --agent claude --yes --json`")
    expect(prompt).toContain("Don't add --overwrite.")
    expect(prompt).toContain("If there's a conflict, stop and show me.")
    expect(INIT_COMMAND).toBe("npx werewolf-ui@latest init")
  })

  test("six features, three guides and six questions in both languages", () => {
    for (const lang of locales) {
      const c = homeCopy(lang)
      expect(c.inside.cards.map((card) => card.id)).toEqual(["tokens", "components", "cli", "rules", "mcp", "docs"])
      expect(c.guides.cards.map((card) => card.href)).toEqual(["/docs/installation", "/docs/foundations/colors", "/components"])
      expect(c.faq.items).toHaveLength(6)
      expect(Object.keys(c.pro.screens)).toEqual([...PRO_SCREENS])
    }
  })

  test("Works with stays hidden until its flag is on", () => {
    expect(worksWithEnabled({})).toBe(false)
    expect(worksWithEnabled({ NEXT_PUBLIC_HOME_WORKS_WITH: "1" })).toBe(true)
  })

  test("no em dash, no price and no 'best' anywhere in the copy", () => {
    for (const lang of locales) {
      const text = JSON.stringify(homeCopy(lang))
      expect(text).not.toContain("\u2014")
      expect(text).not.toMatch(/\$\d|\bbest\b/i)
    }
  })

  test("the Markdown version keeps the prompt, the guides and the questions", () => {
    const md = docToMarkdown(homeDoc("en", { getStarted: "Get started" }))
    expect(md).toContain("npx werewolf-ui@latest init --agent <id> --yes --json")
    expect(md).toContain("[Installation](/docs/installation)")
    expect(md).toContain("What is Werewolf?")
    expect(md).not.toContain("\u2014")
  })
})
```

Check the import path of `docToMarkdown` before running: `rg -n "export function docToMarkdown" apps/docs/lib` and use that module path.

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/home-copy.test.ts`. Expected: FAIL with "h1Text is not a function" (or a missing export).

- [ ] **Step 3: Implement.** In `apps/docs/lib/docs/home.ts`, keep the existing `demoUi` objects of both languages unchanged, and replace everything else with:

```ts
import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

type Env = Record<string, string | undefined>

export const AGENTS = [
  { id: "cursor", label: "Cursor" },
  { id: "claude", label: "Claude Code" },
  { id: "copilot", label: "Copilot" },
  { id: "windsurf", label: "Windsurf" },
  { id: "gemini", label: "Gemini CLI" },
  { id: "cline", label: "Cline" },
  { id: "other", label: "Other" },
] as const

export type AgentId = (typeof AGENTS)[number]["id"]

export const INIT_COMMAND = "npx werewolf-ui@latest init"

export const promptFor = (id: AgentId | "<id>") =>
  `Run \`${INIT_COMMAND} --agent ${id} --yes --json\`. Don't add --overwrite. If there's a conflict, stop and show me. Then tell me which files were created, updated or unchanged.`

export const PRO_SCREENS = ["activity", "business", "conversion", "operations"] as const
export type ProScreen = (typeof PRO_SCREENS)[number]

export const worksWithEnabled = (env: Env = process.env) => env.NEXT_PUBLIC_HOME_WORKS_WITH === "1"

export type InsideId = "tokens" | "components" | "cli" | "rules" | "mcp" | "docs"

export type HomeCopy = {
  eyebrow: string
  h1: { before: string; shimmer: string; after: string }
  subhead: string
  primary: string
  secondary: string
  prompt: { lead: string; agentsLabel: string; other: string; copy: string; copied: string; terminal: string }
  tiles: { notifications: string; paid: string; volume: string; revenue: string; save: string; remember: string }
  worksWith: string
  intro: { eyebrow: string; title: string; text: string; before: string; after: string; handle: string }
  inside: {
    eyebrow: string
    title: string
    cards: { id: InsideId; title: string; text: string }[]
    cli: { done: string[] }
    rules: string[]
    mcp: { call: string; reply: string }
    docsSample: { en: string; vi: string }
  }
  playground: { eyebrow: string; title: string; text: string }
  pro: { eyebrow: string; title: string; text: string; cta: string; screensLabel: string; fallback: string; screens: Record<ProScreen, string> }
  guides: { eyebrow: string; title: string; cards: { title: string; text: string; href: string }[] }
  faq: { eyebrow: string; title: string; items: { q: string; a: string }[] }
  banner: { cta: string }
  demoUi: DemoUi
}
```

`DemoUi` is the existing `demoUi` type, moved to its own `type DemoUi = { card: {...}; table: {...}; dialog: {...} }` with the same fields as today.

The copy (EN):

```ts
  en: {
    eyebrow: "Open source · MIT",
    h1: { before: "Ship apps that look ", shimmer: "designed", after: " from the first prompt." },
    subhead: "Your AI writes the code. Werewolf makes it look right.",
    primary: "Get Started",
    secondary: "Browse components",
    prompt: {
      lead: "Paste this into your coding agent. It sets everything up.",
      agentsLabel: "Your coding agent",
      other: "Other",
      copy: "Copy prompt",
      copied: "Copied",
      terminal: "Prefer the terminal?",
    },
    tiles: { notifications: "Email notifications", paid: "Paid", volume: "Volume", revenue: "Revenue", save: "Save", remember: "Remember me" },
    worksWith: "Works with Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline",
    intro: {
      eyebrow: "Compare",
      title: "Same prompt. Different result.",
      text: "Left is what your AI ships by default. Right is the same prompt with Werewolf installed. Same app, just with real spacing, real contrast and components that match.",
      before: "Default AI",
      after: "With Werewolf",
      handle: "Compare the two screens",
    },
    inside: {
      eyebrow: "Inside",
      title: "What's in the box",
      cards: [
        { id: "tokens", title: "Tokens", text: "Color, radius and spacing by role, so changing a theme doesn't break anything." },
        { id: "components", title: "Components", text: "React + Tailwind v4, copied into your project. You own the code." },
        { id: "cli", title: "CLI", text: "One command sets up tokens and agent rules." },
        { id: "rules", title: "Agent rules", text: "`init` writes rules your coding agent reads before it touches UI." },
        { id: "mcp", title: "MCP", text: "Your agent looks up the right component instead of guessing." },
        { id: "docs", title: "Bilingual docs", text: "English and Vietnamese, written so both people and AI can read them." },
      ],
      cli: { done: ["Tokens ready", "Agent rules written", "Components can be added"] },
      rules: ["Use alias tokens. Never hardcode a color.", "Pick one size per region.", "Hover and pressed are overlays."],
      mcp: { call: "get_component(\"button\")", reply: "props, variants, tokens, examples" },
      docsSample: { en: "Every component with live examples.", vi: "Toàn bộ component kèm ví dụ chạy thật." },
    },
    playground: {
      eyebrow: "Theme",
      title: "Try a theme on this page",
      text: "Pick a mode, or open Customize for accent, gray tint and radius. The screen below, and the whole site, follow.",
    },
    pro: {
      eyebrow: "Pro",
      title: "Whole screens, built from the same parts",
      text: "Dashboards made only from Werewolf components and tokens. Each one follows the theme you pick here.",
      cta: "Explore Pro",
      screensLabel: "Pro screens",
      fallback: "See every screen on the Pro page.",
      screens: { activity: "Product activity", business: "Business review", conversion: "Conversion and retention", operations: "Service operations" },
    },
    guides: {
      eyebrow: "Guides",
      title: "Start here",
      cards: [
        { title: "Installation", text: "Add Werewolf to a new or existing project.", href: "/docs/installation" },
        { title: "Foundations", text: "Color, type, radius and the rules behind them.", href: "/docs/foundations/colors" },
        { title: "Components", text: "Every component with live examples.", href: "/components" },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "Questions",
      items: [
        { q: "What is Werewolf?", a: "A design system made for building with AI. Tokens, components and rules your coding agent follows." },
        { q: "Which AI tools does it work with?", a: "`init` creates rules for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline." },
        { q: "Why not just prompt \"make it look nice\"?", a: "That prompt gives a different look every time. Werewolf gives your agent the same rules every time, so screen 10 matches screen 1." },
        { q: "Do I need to know design?", a: "No. The design decisions are already in the tokens and rules." },
        {
          q: "How do I start, and what stack does it need?",
          a: "Easiest way: copy the prompt above into your AI tool and let it run `init`. Components and the CLI need React 19 and Tailwind v4 (Next.js or Vite). Tokens also export to CSS, JSON, SwiftUI and Compose.",
        },
        {
          q: "What's free and what's Pro?",
          a: "Tokens, components, the CLI and the MCP server are free under MIT. Pro adds whole screens and large agent components, bought once on the Pro page.",
        },
      ],
    },
    banner: { cta: "Get Started" },
    demoUi: { /* existing English demoUi, unchanged */ },
  },
```

The copy (VI):

```ts
  vi: {
    eyebrow: "Mã nguồn mở · MIT",
    h1: { before: "Ship app nhìn như ", shimmer: "có designer", after: ", ngay từ prompt đầu tiên." },
    subhead: "AI viết code, Werewolf lo phần đẹp.",
    primary: "Bắt đầu",
    secondary: "Xem components",
    prompt: {
      lead: "Dán đoạn này vào AI agent bạn đang dùng. Nó tự cài phần còn lại.",
      agentsLabel: "AI agent của bạn",
      other: "Khác",
      copy: "Copy prompt",
      copied: "Đã copy",
      terminal: "Thích dùng terminal?",
    },
    tiles: { notifications: "Thông báo qua email", paid: "Đã trả", volume: "Âm lượng", revenue: "Doanh thu", save: "Lưu", remember: "Ghi nhớ đăng nhập" },
    worksWith: "Dùng được với Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline",
    intro: {
      eyebrow: "So sánh",
      title: "Cùng một prompt, khác hẳn kết quả.",
      text: "Bên trái là UI AI tự làm. Bên phải là cùng prompt đó, có cài Werewolf. Vẫn app đó, chỉ là khoảng cách, độ tương phản và component đã khớp nhau.",
      before: "AI tự làm",
      after: "Có Werewolf",
      handle: "So sánh hai màn hình",
    },
    inside: {
      eyebrow: "Bên trong",
      title: "Có gì bên trong",
      cards: [
        { id: "tokens", title: "Tokens", text: "Màu, bo góc, khoảng cách đặt theo vai trò, đổi theme không vỡ." },
        { id: "components", title: "Components", text: "React và Tailwind v4, copy thẳng vào dự án, code là của bạn." },
        { id: "cli", title: "CLI", text: "Một lệnh là có token và rule cho agent." },
        { id: "rules", title: "Agent rules", text: "`init` ghi rule để agent đọc trước khi động vào UI." },
        { id: "mcp", title: "MCP", text: "Agent tra đúng component thay vì đoán." },
        { id: "docs", title: "Docs song ngữ", text: "Docs tiếng Anh và tiếng Việt, người đọc được, AI cũng đọc được." },
      ],
      cli: { done: ["Token đã sẵn sàng", "Đã ghi rule cho agent", "Có thể thêm component"] },
      rules: ["Dùng alias token. Không hardcode màu.", "Mỗi vùng chọn một size.", "Hover và pressed là lớp phủ."],
      mcp: { call: "get_component(\"button\")", reply: "props, variants, tokens, examples" },
      docsSample: { en: "Every component with live examples.", vi: "Toàn bộ component kèm ví dụ chạy thật." },
    },
    playground: {
      eyebrow: "Theme",
      title: "Thử theme ngay trên trang này",
      text: "Chọn chế độ sáng tối, hoặc mở Tùy chỉnh để đổi accent, độ ám xám và bo góc. Màn hình bên dưới, và cả trang, đổi theo.",
    },
    pro: {
      eyebrow: "Pro",
      title: "Màn hình hoàn chỉnh, ghép từ cùng bộ component",
      text: "Dashboard làm hoàn toàn từ component và token của Werewolf. Mỗi màn hình theo đúng theme bạn chọn ở đây.",
      cta: "Xem Pro",
      screensLabel: "Màn hình Pro",
      fallback: "Xem toàn bộ màn hình trên trang Pro.",
      screens: { activity: "Hoạt động sản phẩm", business: "Báo cáo kinh doanh", conversion: "Chuyển đổi và giữ chân", operations: "Vận hành dịch vụ" },
    },
    guides: {
      eyebrow: "Hướng dẫn",
      title: "Bắt đầu từ đây",
      cards: [
        { title: "Cài đặt", text: "Thêm Werewolf vào dự án mới hoặc dự án đang có.", href: "/docs/installation" },
        { title: "Nền tảng", text: "Màu, chữ, bo góc và quy tắc đằng sau.", href: "/docs/foundations/colors" },
        { title: "Components", text: "Toàn bộ component kèm ví dụ chạy thật.", href: "/components" },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "Câu hỏi",
      items: [
        { q: "Werewolf là gì?", a: "Một design system làm cho việc build bằng AI. Có token, component và rule để agent làm theo." },
        { q: "Dùng với AI tool nào?", a: "`init` tạo rule cho Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline." },
        { q: "Sao không prompt \"làm đẹp vào\" là xong?", a: "Prompt đó mỗi lần ra một kiểu. Werewolf đưa agent cùng một bộ rule, nên màn thứ 10 vẫn khớp màn đầu tiên." },
        { q: "Có cần biết design không?", a: "Không. Phần quyết định design đã nằm sẵn trong token và rule." },
        {
          q: "Bắt đầu thế nào, cần stack gì?",
          a: "Cách dễ nhất: copy prompt ở trên dán vào AI tool, để nó tự chạy `init`. Component và CLI cần React 19 và Tailwind v4 (Next.js hoặc Vite). Token còn xuất được ra CSS, JSON, SwiftUI và Compose.",
        },
        {
          q: "Cái gì miễn phí, cái gì là Pro?",
          a: "Token, component, CLI và MCP server miễn phí theo MIT. Pro thêm các màn hình hoàn chỉnh và component lớn cho agent, mua một lần trên trang Pro.",
        },
      ],
    },
    banner: { cta: "Bắt đầu" },
    demoUi: { /* existing Vietnamese demoUi, unchanged */ },
  },
```

Helpers and the Markdown version:

```ts
export const homeCopy = (lang: Lang): HomeCopy => copy[lang]

export const h1Text = (c: HomeCopy) => `${c.h1.before}${c.h1.shimmer}${c.h1.after}`

export function homeDoc(lang: Lang, labels: { getStarted: string }): Doc {
  const c = copy[lang]
  return {
    path: "/",
    title: h1Text(c),
    description: "",
    intro: c.subhead,
    sections: [
      {
        id: "prompt",
        title: c.prompt.copy,
        blocks: [
          { type: "p", text: c.prompt.lead },
          { type: "code", code: promptFor("<id>"), lang: "text" },
          { type: "p", text: `${c.prompt.terminal} \`${INIT_COMMAND}\`` },
        ],
      },
      { id: "compare", title: c.intro.title, blocks: [{ type: "p", text: c.intro.text }] },
      { id: "inside", title: c.inside.title, blocks: [{ type: "list", items: c.inside.cards.map((card) => `**${card.title}.** ${card.text}`) }] },
      { id: "guides", title: c.guides.title, blocks: [{ type: "list", items: c.guides.cards.map((card) => `[${card.title}](${card.href}): ${card.text}`) }] },
      { id: "faq", title: c.faq.title, blocks: [{ type: "list", items: c.faq.items.map((item) => `**${item.q}** ${item.a}`) }] },
      { id: "get-started", title: labels.getStarted, blocks: [{ type: "p", text: `[${labels.getStarted}](/docs/installation)` }] },
    ],
  }
}
```

Remove the `format` import if unused. In `apps/docs/lib/docs/all.ts` change `homeDoc(lang, components.length, {` to `homeDoc(lang, {`; remove the `components` import there if nothing else uses it.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/home-copy.test.ts`. Expected: PASS (6 tests). `docs-pages.test.tsx` and `home-page.tsx` fail to compile until Task 15; that is expected here, so do not run the full suite yet.

- [ ] **Step 5: Commit.** `git add -A apps/docs/lib apps/docs/test/home-copy.test.ts && git commit -m "feat(docs): homepage copy from the 2026-10-16 plan in English and Vietnamese"`

---

### Task 10: Effects loader and reveal on scroll

**Files:**

- Create: `apps/docs/components/home/pro-effects.tsx`, `apps/docs/components/home/reveal.tsx`
- Test: `apps/docs/test/home-motion.test.tsx`

**Interfaces:**

- Consumes: `PRO_EFFECTS_CSS`, `PRO_EFFECTS_JS` (Task 2).
- Produces: `ProEffects({ enabled: boolean })` (renders nothing; adds `<link data-slot="pro-effects">` while mounted); `Reveal({ children; className?; step?: number })` with `data-reveal="static" | "waiting" | "shown"`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/home-motion.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ProEffects } from "@/components/home/pro-effects"
import { Reveal } from "@/components/home/reveal"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let observed: ((entries: { isIntersecting: boolean }[]) => void) | null = null
class FakeObserver {
  constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
    observed = cb
  }
  observe() {}
  disconnect() {}
}

describe("home motion", () => {
  let container: HTMLDivElement
  let root: Root
  let reduce = false

  beforeEach(() => {
    reduce = false
    window.matchMedia = ((query: string) => ({
      matches: query.includes("reduce") ? reduce : false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.head.querySelectorAll('[data-slot="pro-effects"]').forEach((el) => el.remove())
  })

  test("the effects stylesheet loads only with the zone, and leaves with the page", async () => {
    await act(async () => root.render(<ProEffects enabled={false} />))
    expect(document.head.querySelector('[data-slot="pro-effects"]')).toBeNull()
    await act(async () => root.render(<ProEffects enabled />))
    const link = document.head.querySelector<HTMLLinkElement>('link[data-slot="pro-effects"]')!
    expect(link.getAttribute("href")).toBe("/pro/effects.css")
    expect(link.rel).toBe("stylesheet")
    await act(async () => root.render(null))
    expect(document.head.querySelector('[data-slot="pro-effects"]')).toBeNull()
  })

  test("content below the fold waits, then shows when it scrolls in", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect)
    await act(async () => root.render(<Reveal>below</Reveal>))
    const el = container.querySelector("[data-reveal]")!
    expect(el.getAttribute("data-reveal")).toBe("waiting")
    await act(async () => observed!([{ isIntersecting: true }]))
    expect(el.getAttribute("data-reveal")).toBe("shown")
    vi.restoreAllMocks()
  })

  test("content in view and reduced motion never hide", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 10 } as DOMRect)
    await act(async () => root.render(<Reveal>above</Reveal>))
    expect(container.querySelector("[data-reveal]")!.getAttribute("data-reveal")).toBe("static")
    vi.restoreAllMocks()
    reduce = true
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect)
    await act(async () => root.render(<Reveal key="b">below</Reveal>))
    expect(container.querySelector("[data-reveal]")!.getAttribute("data-reveal")).toBe("static")
    vi.restoreAllMocks()
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/home-motion.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/home/pro-effects"".

- [ ] **Step 3: Implement.** Create `apps/docs/components/home/pro-effects.tsx`:

```tsx
"use client"

import * as React from "react"

import { PRO_EFFECTS_CSS, PRO_EFFECTS_JS } from "@/lib/pro-zone"

type EffectsModule = { trackSpotlight?: (element: HTMLElement) => (() => void) | void }

export function ProEffects({ enabled }: { enabled: boolean }) {
  React.useEffect(() => {
    if (!enabled) return
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = PRO_EFFECTS_CSS
    link.dataset.slot = "pro-effects"
    document.head.append(link)

    let live = true
    let stops: (() => void)[] = []
    const pointer = window.matchMedia("(pointer: fine)").matches
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (pointer && !still) {
      import(/* webpackIgnore: true */ /* turbopackIgnore: true */ PRO_EFFECTS_JS)
        .then((mod: EffectsModule) => {
          if (!live || typeof mod.trackSpotlight !== "function") return
          stops = [...document.querySelectorAll<HTMLElement>("[data-track-spotlight]")]
            .map((element) => mod.trackSpotlight!(element))
            .filter((stop): stop is () => void => typeof stop === "function")
        })
        .catch(() => {})
    }
    return () => {
      live = false
      stops.forEach((stop) => stop())
      link.remove()
    }
  }, [enabled])
  return null
}
```

Create `apps/docs/components/home/reveal.tsx`:

```tsx
"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

export function Reveal({ children, className, step = 0 }: { children: React.ReactNode; className?: string; step?: number }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [state, setState] = React.useState<"static" | "waiting" | "shown">("static")

  React.useEffect(() => {
    const element = ref.current!
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (element.getBoundingClientRect().top < window.innerHeight) return
    setState("waiting")
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setState("shown")
        observer.disconnect()
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      data-reveal={state}
      style={step ? { transitionDelay: `calc(var(--duration-fast) * ${step})` } : undefined}
      className={cn(
        "transition-[opacity,translate] duration-slow ease-enter data-[reveal=waiting]:translate-y-xl data-[reveal=waiting]:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  )
}
```

Confirm the custom property name with `rg -n "\-\-duration-fast:" dist/tokens/web/werewolf.css`; if it differs, use the printed name.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/home-motion.test.tsx`. Expected: PASS (3 tests).

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): load Pro effects from the zone and reveal homepage sections on scroll"`

---

### Task 11: Hero

**Files:**

- Create: `apps/docs/components/home/hero.tsx`, `apps/docs/components/home/copy-prompt.tsx`, `apps/docs/components/home/hero-tiles.tsx`
- Modify: `apps/docs/app/globals.css` (append keyframes)
- Test: `apps/docs/test/home-hero.test.tsx`

**Interfaces:**

- Consumes: `HomeCopy`, `h1Text`, `AGENTS`, `AgentId`, `promptFor`, `INIT_COMMAND` (Task 9).
- Produces: `Hero({ lang: Lang; copy: HomeCopy })`; `CopyPrompt({ copy: HomeCopy["prompt"] })` (root `data-slot="copy-prompt"`, text `data-slot="prompt-text"`); `HeroTiles({ copy: HomeCopy["tiles"] })`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/home-hero.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { CopyPrompt } from "@/components/home/copy-prompt"
import { Hero } from "@/components/home/hero"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("hero", () => {
  const html = renderToStaticMarkup(<Hero lang="en" copy={homeCopy("en")} />)

  test("one h1 with the shimmer phrase, the subhead and both calls to action", () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h1[^>]*>Ship apps that look <span data-shimmer="">designed<\/span> from the first prompt\.<\/h1>/)
    expect(html).toContain("Your AI writes the code. Werewolf makes it look right.")
    expect(html).toMatch(/<a[^>]*href="\/docs\/installation"[^>]*data-glow=""[^>]*>Get Started<\/a>|<a[^>]*data-glow=""[^>]*href="\/docs\/installation"[^>]*>Get Started<\/a>/)
    expect(html).toMatch(/<a[^>]*href="\/components"[^>]*>Browse components<\/a>/)
    expect(html).toContain("npx werewolf-ui@latest init")
  })

  test("aurora and grain on the section, beam on the prompt card, decorative tiles are inert", () => {
    expect(html).toMatch(/<section[^>]*data-aurora=""[^>]*data-grain=""/)
    expect(html).toMatch(/data-slot="copy-prompt"[^>]*data-beam=""|data-beam=""[^>]*data-slot="copy-prompt"/)
    expect(html).toMatch(/<div[^>]*aria-hidden="true"[^>]*inert=""/)
  })

  test("Vietnamese hero", () => {
    const vi_ = renderToStaticMarkup(<Hero lang="vi" copy={homeCopy("vi")} />)
    expect(vi_).toContain('href="/vi/docs/installation"')
    expect(vi_).toContain("có designer")
  })
})

describe("copy prompt", () => {
  test("picking an agent fills its id and Copy writes the exact prompt", async () => {
    const writeText = vi.fn(async () => {})
    Object.assign(navigator, { clipboard: { writeText } })
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<CopyPrompt copy={homeCopy("en").prompt} />))
    const text = () => container.querySelector('[data-slot="prompt-text"]')!.textContent!
    expect(text()).toContain("--agent cursor")
    const claude = [...container.querySelectorAll("button")].find((b) => b.textContent === "Claude Code")!
    await act(async () => claude.click())
    expect(text()).toContain("--agent claude")
    const copyButton = [...container.querySelectorAll("button")].find((b) => b.textContent === "Copy prompt")!
    await act(async () => copyButton.click())
    expect(writeText).toHaveBeenCalledWith(text())
    expect(container.querySelector('[role="status"]')!.textContent).toBe("Copied")
    await act(async () => root.unmount())
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/home-hero.test.tsx`. Expected: FAIL with "Failed to resolve import "@/components/home/copy-prompt"".

- [ ] **Step 3: Implement.** Create `apps/docs/components/home/copy-prompt.tsx`:

```tsx
"use client"

import * as React from "react"
import { IconCheck, IconCopy } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { AGENTS, promptFor, type AgentId, type HomeCopy } from "@/lib/docs/home"

export function CopyPrompt({ copy }: { copy: HomeCopy["prompt"] }) {
  const [agent, setAgent] = React.useState<AgentId>("cursor")
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const text = promptFor(agent)

  const write = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      data-slot="copy-prompt"
      data-beam=""
      className="relative flex w-full max-w-2xl flex-col gap-md rounded-container border border-border bg-background-surface p-lg text-start shadow-med"
    >
      <p className="text-sm text-text-secondary">{copy.lead}</p>
      <ToggleGroup
        type="single"
        size="sm"
        value={agent}
        onValueChange={(value: string) => value && setAgent(value as AgentId)}
        aria-label={copy.agentsLabel}
        className="flex-wrap"
      >
        {AGENTS.map((item) => (
          <ToggleGroupItem key={item.id} value={item.id}>
            {item.id === "other" ? copy.other : item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-element bg-background-page p-md font-mono text-sm text-text-primary">
        <code data-slot="prompt-text">{text}</code>
      </pre>
      <div className="flex justify-end">
        <Button variant="secondary" size="md" onClick={() => void write().catch(() => {})}>
          {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
          {copied ? copy.copied : copy.copy}
        </Button>
      </div>
      <span role="status" className="sr-only">
        {copied ? copy.copied : ""}
      </span>
    </div>
  )
}
```

The copy button text changes to "Copied" after a press; the test finds it by "Copy prompt" before pressing, which is the initial label.

Create `apps/docs/components/home/hero-tiles.tsx`:

```tsx
import type * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Slider } from "@/registry/werewolf/ui/slider"
import { Switch } from "@/registry/werewolf/ui/switch"
import type { HomeCopy } from "@/lib/docs/home"

function Tile({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "absolute rounded-container border border-border bg-background-surface p-md shadow-med",
        "motion-safe:animate-[hero-drift_linear_both] motion-safe:[animation-timeline:scroll()] motion-safe:[animation-range:0_100vh] pointer-coarse:animate-none",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function HeroTiles({ copy }: { copy: HomeCopy["tiles"] }) {
  return (
    <div aria-hidden="true" inert className="pointer-events-none absolute inset-0 hidden lg:block">
      <Tile className="start-[4%] top-[18%] [--drift:calc(var(--spacing-3xl)*-1)]">
        <Switch size="md" label={copy.notifications} defaultChecked />
      </Tile>
      <Tile className="end-[5%] top-[16%] [--drift:calc(var(--spacing-2xl)*-1)]">
        <DataTrend label={copy.revenue} value="12.4k" trend="up" change="8%" size="sm" />
      </Tile>
      <Tile className="start-[8%] top-[52%] w-56 [--drift:calc(var(--spacing-xl)*-1)]">
        <Slider defaultValue={[64]} aria-label={copy.volume} />
      </Tile>
      <Tile className="end-[8%] top-[50%] flex items-center gap-sm [--drift:calc(var(--spacing-3xl)*-1)]">
        <Avatar alt="" size="md">AL</Avatar>
        <Badge variant="success">{copy.paid}</Badge>
      </Tile>
      <Tile className="start-[18%] top-[74%] flex items-center gap-md [--drift:calc(var(--spacing-2xl)*-1)]">
        <Checkbox defaultChecked aria-label={copy.remember} />
        <Button variant="secondary" size="sm">{copy.save}</Button>
      </Tile>
    </div>
  )
}
```

Before writing, confirm the props used here against the registry: `rg -n "label\b|size" registry/werewolf/ui/switch.tsx | head`, `rg -n "variant" registry/werewolf/ui/badge.tsx | head`, `rg -n "aria-label|label" registry/werewolf/ui/checkbox.tsx | head`. Adjust prop names to the registry if they differ (for example a Checkbox that takes `label`).

Create `apps/docs/components/home/hero.tsx`:

```tsx
import Link from "next/link"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { INIT_COMMAND, type HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { CopyPrompt } from "./copy-prompt"
import { HeroTiles } from "./hero-tiles"

export function Hero({ lang, copy }: { lang: Lang; copy: HomeCopy }) {
  return (
    <section
      aria-labelledby="hero-title"
      data-aurora=""
      data-grain=""
      data-effect-palette="aurora"
      className="relative isolate -mt-(--site-header-height) flex flex-col items-center gap-lg px-md pt-[calc(var(--site-header-height,4rem)+var(--spacing-4xl))] pb-[calc(var(--spacing-5xl)*2)] text-center md:px-xl"
    >
      <HeroTiles copy={copy.tiles} />
      <Badge className="relative">{copy.eyebrow}</Badge>
      <h1 id="hero-title" className="relative max-w-3xl text-heading-1">
        {copy.h1.before}
        <span data-shimmer="">{copy.h1.shimmer}</span>
        {copy.h1.after}
      </h1>
      <p className="relative max-w-2xl text-md text-text-secondary">{copy.subhead}</p>
      <CopyPrompt copy={copy.prompt} />
      <div className="relative flex flex-wrap justify-center gap-md">
        <Button asChild size="lg" variant="glossy">
          <Link href={localePath(lang, "/docs/installation")} data-glow="">
            {copy.primary}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href={localePath(lang, "/components")}>{copy.secondary}</Link>
        </Button>
      </div>
      <p className="relative text-sm text-text-secondary">
        {copy.prompt.terminal} <code className="font-mono text-text-primary">{INIT_COMMAND}</code>
      </p>
    </section>
  )
}
```

Append to `apps/docs/app/globals.css`:

```css
@keyframes hero-drift {
  to {
    translate: 0 var(--drift, 0);
  }
}
```

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/home-hero.test.tsx`. Expected: PASS (4 tests).

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): homepage hero with the copy-prompt box and live component tiles"`

---

### Task 12: Same prompt, different result

**Files:**

- Create: `apps/docs/components/home/compare-slider.tsx`, `apps/docs/components/home/compare-screens.tsx`
- Test: `apps/docs/test/home-compare.test.tsx`

**Interfaces:**

- Consumes: `HomeCopy["intro"]`, `HomeCopy["demoUi"]` (Task 9).
- Produces: `CompareSlider({ before: React.ReactNode; after: React.ReactNode; labels: HomeCopy["intro"] })` with root `data-slot="compare"`; `GenericScreen({ copy: HomeCopy["demoUi"]["card"] })`; `WerewolfScreen({ copy: HomeCopy["demoUi"]["card"] })`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/home-compare.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { describe, expect, test } from "vitest"

import { CompareSlider } from "@/components/home/compare-slider"
import { GenericScreen, WerewolfScreen } from "@/components/home/compare-screens"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const c = homeCopy("en")

describe("compare slider", () => {
  test("a labelled range moves the split, both sides are rendered markup", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <CompareSlider before={<GenericScreen copy={c.demoUi.card} />} after={<WerewolfScreen copy={c.demoUi.card} />} labels={c.intro} />,
      ),
    )
    const range = container.querySelector<HTMLInputElement>('input[type="range"]')!
    expect(range.getAttribute("aria-label")).toBe("Compare the two screens")
    expect(range.value).toBe("50")
    const frame = container.querySelector<HTMLElement>('[data-slot="compare"]')!
    expect(frame.style.getPropertyValue("--split")).toBe("50%")
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(range, "20")
      range.dispatchEvent(new Event("input", { bubbles: true }))
    })
    expect(frame.style.getPropertyValue("--split")).toBe("20%")
    expect(range.getAttribute("aria-valuetext")).toBe("20%")
    expect(container.textContent).toContain("Default AI")
    expect(container.textContent).toContain("With Werewolf")
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull()
    await act(async () => root.unmount())
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/home-compare.test.tsx`. Expected: FAIL with a missing import.

- [ ] **Step 3: Implement.** Create `apps/docs/components/home/compare-slider.tsx`:

```tsx
"use client"

import * as React from "react"
import { IconArrowsHorizontal } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"

export function CompareSlider({
  before,
  after,
  labels,
}: {
  before: React.ReactNode
  after: React.ReactNode
  labels: HomeCopy["intro"]
}) {
  const [split, setSplit] = React.useState(50)
  return (
    <div
      data-slot="compare"
      style={{ "--split": `${split}%` } as React.CSSProperties}
      className="relative grid overflow-hidden rounded-container border border-border bg-background-page has-[input:focus-visible]:focus-ring"
    >
      <div aria-hidden="true" inert className="[grid-area:1/1] p-lg">
        {before}
      </div>
      <div aria-hidden="true" inert className="[grid-area:1/1] bg-background-page p-lg [clip-path:inset(0_0_0_var(--split))]">
        {after}
      </div>
      <Badge className="pointer-events-none absolute start-md top-md">{labels.before}</Badge>
      <Badge variant="info" className="pointer-events-none absolute end-md top-md">{labels.after}</Badge>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-(--split) w-px bg-border">
        <span className="absolute top-1/2 start-1/2 flex size-element-md -translate-1/2 items-center justify-center rounded-full border border-border bg-background-raised shadow-med">
          <IconArrowsHorizontal size={16} className="text-icon-secondary" />
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={split}
        onChange={(event) => setSplit(Number(event.target.value))}
        aria-label={labels.handle}
        aria-valuetext={`${split}%`}
        className="absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0"
      />
    </div>
  )
}
```

Confirm `bg-border` exists as a background utility (`rg -n "\-\-color-border:" dist/tokens/web/tailwind.css`); if Tailwind generates no `bg-border`, use `bg-border-control` or the divider token that `rg -n "border" tokens/alias.json` lists for backgrounds, never a raw color. Check `variant="info"` on Badge the same way; fall back to the default variant.

Create `apps/docs/components/home/compare-screens.tsx`:

```tsx
import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/werewolf/ui/card"
import { Field, FieldControl, FieldLabel } from "@/registry/werewolf/ui/field"
import { Input } from "@/registry/werewolf/ui/input"
import { Switch } from "@/registry/werewolf/ui/switch"
import type { HomeCopy } from "@/lib/docs/home"

type CardCopy = HomeCopy["demoUi"]["card"]

export function GenericScreen({ copy }: { copy: CardCopy }) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-2xs rounded-inner border border-border bg-background-surface p-xs text-sm">
      <p className="text-sm text-text-primary">{copy.title}</p>
      <p className="text-sm text-text-primary">{copy.description}</p>
      <label className="text-sm text-text-primary">
        {copy.name}
        <input readOnly placeholder={copy.namePlaceholder} className="mt-2xs block w-full rounded-full border border-border bg-background-page px-xs text-sm" />
      </label>
      <label className="flex items-center gap-2xs text-sm text-text-primary">
        <input type="checkbox" readOnly defaultChecked />
        {copy.notifications}
      </label>
      <div className="flex gap-2xs">
        <button type="button" className="rounded-inner border border-border bg-background-raised px-xs text-sm">
          {copy.cancel}
        </button>
        <button type="button" className="rounded-full border border-border bg-background-raised px-xs text-sm">
          {copy.save}
        </button>
      </div>
    </div>
  )
}

export function WerewolfScreen({ copy }: { copy: CardCopy }) {
  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-lg">
        <Field>
          <FieldLabel>{copy.name}</FieldLabel>
          <FieldControl>
            <Input placeholder={copy.namePlaceholder} />
          </FieldControl>
        </Field>
        <Switch size="md" label={copy.notifications} defaultChecked />
      </CardContent>
      <CardFooter>
        <Button variant="secondary">{copy.cancel}</Button>
        <Button variant="glossy">{copy.save}</Button>
      </CardFooter>
    </Card>
  )
}
```

The generic side is deliberately flat (one text size, cramped gaps, mixed radius, native controls) but still uses only tokens and keeps readable contrast.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/home-compare.test.tsx`. Expected: PASS.

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): before and after slider for the same prompt"`

---

### Task 13: What's in the box

**Files:**

- Create: `apps/docs/components/home/inside-bento.tsx`
- Test: `apps/docs/test/home-bento.test.tsx`

**Interfaces:**

- Consumes: `HomeCopy["inside"]`, `INIT_COMMAND` (Task 9); `Reveal` (Task 10); `Inline` from `components/doc-view`.
- Produces: `InsideBento({ lang: Lang; copy: HomeCopy["inside"]; tokenNames: ReadonlySet<string> })`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/home-bento.test.tsx`:

```tsx
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { InsideBento } from "@/components/home/inside-bento"
import { tokenNames } from "@/lib/docs"
import { homeCopy } from "@/lib/docs/home"

describe("what's in the box", () => {
  const html = renderToStaticMarkup(<InsideBento lang="en" copy={homeCopy("en").inside} tokenNames={tokenNames()} />)

  test("six cells in plan order, each a spotlight that tracks the pointer", () => {
    const titles = [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1])
    expect(titles).toEqual(["Tokens", "Components", "CLI", "Agent rules", "MCP", "Bilingual docs"])
    expect(html.match(/data-spotlight=""/g)).toHaveLength(6)
    expect(html.match(/data-track-spotlight=""/g)).toHaveLength(6)
  })

  test("two wide cells", () => {
    expect(html.match(/md:col-span-2/g)).toHaveLength(1)
    expect(html.match(/md:col-span-3/g)).toHaveLength(1)
  })

  test("the demos are real: token names, the init command, the MCP call", () => {
    expect(html).toContain("color-accent")
    expect(html).toContain("npx werewolf-ui@latest init")
    expect(html).toContain("get_component(&quot;button&quot;)")
    expect(html).toContain('data-slot="switch"')
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/home-bento.test.tsx`. Expected: FAIL with a missing import.

- [ ] **Step 3: Implement.** Create `apps/docs/components/home/inside-bento.tsx`:

```tsx
"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Switch } from "@/registry/werewolf/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { Inline } from "@/components/doc-view"
import { INIT_COMMAND, type HomeCopy, type InsideId } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { Reveal } from "./reveal"

const SPAN: Partial<Record<InsideId, string>> = { tokens: "md:col-span-2", docs: "md:col-span-3" }

const mono = "rounded-element bg-background-page p-md font-mono text-sm text-text-primary"

function TokensDemo() {
  const rows = [
    { name: "color-accent", swatch: "bg-accent" },
    { name: "color-background-raised", swatch: "bg-background-raised border border-border" },
    { name: "color-success", swatch: "bg-success" },
  ]
  return (
    <ul className="flex flex-col gap-sm">
      {rows.map((row) => (
        <li key={row.name} className="flex items-center gap-sm font-mono text-sm text-text-secondary">
          <span aria-hidden className={cn("size-6 rounded-inner", row.swatch)} />
          {row.name}
        </li>
      ))}
    </ul>
  )
}

function ComponentsDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className="flex flex-wrap items-center gap-md">
      <Button variant="secondary" size="sm">{copy.cards[1].title}</Button>
      <Switch size="sm" label={copy.cards[0].title} defaultChecked />
      <Checkbox defaultChecked aria-label={copy.cards[2].title} />
      <Badge variant="success">MIT</Badge>
    </div>
  )
}

function CliDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className={mono}>
      <Reveal>$ {INIT_COMMAND}</Reveal>
      {copy.cli.done.map((line, index) => (
        <Reveal key={line} step={index + 1} className="text-text-success">
          ✓ <span className="text-text-secondary">{line}</span>
        </Reveal>
      ))}
    </div>
  )
}

function RulesDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <ul className={cn(mono, "flex flex-col gap-xs")}>
      {copy.rules.map((rule) => (
        <li key={rule}>- {rule}</li>
      ))}
    </ul>
  )
}

function McpDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className={cn(mono, "flex flex-col gap-xs")}>
      <span>→ {copy.mcp.call}</span>
      <span className="text-text-secondary">← {copy.mcp.reply}</span>
    </div>
  )
}

function DocsDemo({ copy }: { copy: HomeCopy["inside"] }) {
  const [lang, setLang] = React.useState<"en" | "vi">("en")
  return (
    <div className="flex flex-wrap items-center gap-md">
      <ToggleGroup type="single" size="sm" value={lang} onValueChange={(value: string) => value && setLang(value as "en" | "vi")} aria-label={copy.cards[5].title}>
        <ToggleGroupItem value="en" lang="en">EN</ToggleGroupItem>
        <ToggleGroupItem value="vi" lang="vi">VI</ToggleGroupItem>
      </ToggleGroup>
      <p lang={lang} aria-live="polite" className="text-md text-text-primary">{copy.docsSample[lang]}</p>
    </div>
  )
}

export function InsideBento({ lang, copy, tokenNames }: { lang: Lang; copy: HomeCopy["inside"]; tokenNames: ReadonlySet<string> }) {
  const demos: Record<InsideId, React.ReactNode> = {
    tokens: <TokensDemo />,
    components: <ComponentsDemo copy={copy} />,
    cli: <CliDemo copy={copy} />,
    rules: <RulesDemo copy={copy} />,
    mcp: <McpDemo copy={copy} />,
    docs: <DocsDemo copy={copy} />,
  }
  return (
    <ul className="grid gap-lg md:grid-cols-3">
      {copy.cards.map((card) => (
        <li
          key={card.id}
          data-spotlight=""
          data-track-spotlight=""
          className={cn("relative flex flex-col gap-md overflow-clip rounded-container border border-border bg-background-surface p-lg", SPAN[card.id])}
        >
          <div className="relative flex flex-col gap-xs">
            <h3 className="text-md font-medium text-text-primary">{card.title}</h3>
            <p className="text-sm text-text-secondary">
              <Inline text={card.text} lang={lang} tokenNames={tokenNames} />
            </p>
          </div>
          <div className="relative mt-auto">{demos[card.id]}</div>
        </li>
      ))}
    </ul>
  )
}
```

Check before writing: `rg -n "export function Inline" apps/docs/components/doc-view.tsx` (it must be usable from a client component; if `doc-view.tsx` is server-only, render `InsideBento` from a server wrapper that passes each card's `<Inline />` as a prop `texts: Record<InsideId, React.ReactNode>` instead of calling `Inline` here). Confirm `bg-success`, `text-text-success` exist (`rg -n "\-\-color-text-success" dist/tokens/web/tailwind.css`).

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/home-bento.test.tsx`. Expected: PASS (3 tests).

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): what's in the box as a bento of live demos"`

---

### Task 14: Theme playground and Pro screens

**Files:**

- Create: `apps/docs/components/home/live-demo.tsx` (move `LiveDemo` out of `home-page.tsx`), `apps/docs/components/home/theme-playground.tsx`, `apps/docs/components/home/pro-screens.tsx`
- Test: `apps/docs/test/home-pro.test.tsx`

**Interfaces:**

- Consumes: `ThemeSwitch`, `ThemePanel` with `trigger="text"` (Task 4); `PRO_SCREENS`, `ProScreen`, `HomeCopy` (Task 9); `proHref` (Task 2); `proPath`.
- Produces: `LiveDemo({ copy: HomeCopy["demoUi"] })` (same markup as today); `ThemePlayground({ dict: Dictionary; copy: HomeCopy["demoUi"] })`; `ProScreens({ lang: Lang; enabled: boolean; copy: HomeCopy["pro"] })` with root `data-slot="pro-screens"`.

- [ ] **Step 1: Write the failing test.** Create `apps/docs/test/home-pro.test.tsx`:

```tsx
// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ProScreens } from "@/components/home/pro-screens"
import { ThemePlayground } from "@/components/home/theme-playground"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("Pro screens", () => {
  test("without the zone: a list of the screens and a link to Pro, no frames", () => {
    const html = renderToStaticMarkup(<ProScreens lang="en" enabled={false} copy={homeCopy("en").pro} />)
    expect(html).not.toContain("<iframe")
    expect(html).toMatch(/<a[^>]*href="\/pro"[^>]*>Explore Pro<\/a>/)
    for (const title of ["Product activity", "Business review", "Conversion and retention", "Service operations"]) expect(html).toContain(title)
  })

  test("with the zone: tabs of live screens framed from /pro, lazy and titled, following the mode", async () => {
    document.documentElement.setAttribute("data-theme", "light")
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<ProScreens lang="vi" enabled copy={homeCopy("vi").pro} />))
    const frame = container.querySelector("iframe")!
    expect(frame.getAttribute("src")).toBe("/pro/vi/render/screens/activity?theme=light")
    expect(frame.getAttribute("loading")).toBe("lazy")
    expect(frame.getAttribute("title")).toBe("Hoạt động sản phẩm")
    await act(async () => document.documentElement.setAttribute("data-theme", "dark"))
    expect(container.querySelector("iframe")!.getAttribute("src")).toBe("/pro/vi/render/screens/activity?theme=dark")
    expect(container.querySelector('[data-slot="pro-screens"]')!.hasAttribute("data-beam")).toBe(true)
    await act(async () => root.unmount())
  })
})

describe("theme playground", () => {
  test("mode inline, Customize opens the theme panel, the live screen below", () => {
    const html = renderToStaticMarkup(<ThemePlayground dict={getDictionary("en")} copy={homeCopy("en").demoUi} />)
    expect(html).toContain('aria-label="Mode"')
    expect(html).toContain(">Customize<")
    for (const slot of ["card", "field", "input", "switch", "table", "badge", "dialog-trigger"]) expect(html, slot).toContain(`data-slot="${slot}`)
  })
})
```

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/home-pro.test.tsx`. Expected: FAIL with a missing import.

- [ ] **Step 3: Implement.** Create `apps/docs/components/home/live-demo.tsx` with the imports `LiveDemo` uses today and the `LiveDemo` function moved verbatim from `apps/docs/components/home-page.tsx` (including its `{/* md, like the Input above it ... */}` comment removed), exported as `export function LiveDemo`, typed `{ copy: HomeCopy["demoUi"] }`.

Create `apps/docs/components/home/theme-playground.tsx`:

```tsx
import type { Dictionary } from "@/lib/dictionaries"
import type { HomeCopy } from "@/lib/docs/home"
import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
import { LiveDemo } from "./live-demo"

export function ThemePlayground({ dict, copy }: { dict: Dictionary; copy: HomeCopy["demoUi"] }) {
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-center gap-md">
        <ThemeSwitch dict={dict.header} />
        <ThemePanel dict={dict} trigger="text" />
      </div>
      <LiveDemo copy={copy} />
    </div>
  )
}
```

Create `apps/docs/components/home/pro-screens.tsx`:

```tsx
"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { PRO_SCREENS, type HomeCopy, type ProScreen } from "@/lib/docs/home"
import { proPath, writeLangCookie, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/pro-zone"

function useMode() {
  const [mode, setMode] = React.useState<"light" | "dark">("dark")
  React.useEffect(() => {
    const root = document.documentElement
    const read = () => setMode(root.getAttribute("data-theme") === "light" ? "light" : "dark")
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] })
    return () => observer.disconnect()
  }, [])
  return mode
}

function ExplorePro({ lang, copy }: { lang: Lang; copy: HomeCopy["pro"] }) {
  return (
    <Button asChild variant="secondary" size="md">
      <a href={proPath(lang)} onClick={() => writeLangCookie(lang)}>
        {copy.cta}
      </a>
    </Button>
  )
}

export function ProScreens({ lang, enabled, copy }: { lang: Lang; enabled: boolean; copy: HomeCopy["pro"] }) {
  const mode = useMode()
  const [failed, setFailed] = React.useState<ProScreen | null>(null)

  if (!enabled)
    return (
      <div data-slot="pro-screens" className="flex flex-col items-start gap-md">
        <ul className="grid w-full gap-md sm:grid-cols-2">
          {PRO_SCREENS.map((screen) => (
            <li key={screen} className="rounded-container border border-border bg-background-surface p-lg text-md font-medium text-text-primary">
              {copy.screens[screen]}
            </li>
          ))}
        </ul>
        <p className="text-sm text-text-secondary">{copy.fallback}</p>
        <ExplorePro lang={lang} copy={copy} />
      </div>
    )

  return (
    <div className="flex flex-col items-start gap-md">
      <div data-slot="pro-screens" data-beam="" className="relative w-full rounded-container border border-border bg-background-surface shadow-med">
        <Tabs defaultValue={PRO_SCREENS[0]}>
          <div className="flex items-center gap-md overflow-x-auto border-b border-border px-md py-sm">
            <span aria-hidden className="flex gap-xs">
              <span className="size-2 rounded-full bg-background-raised" />
              <span className="size-2 rounded-full bg-background-raised" />
              <span className="size-2 rounded-full bg-background-raised" />
            </span>
            <TabsList variant="segmented" size="sm" aria-label={copy.screensLabel}>
              {PRO_SCREENS.map((screen) => (
                <TabsTrigger key={screen} value={screen}>
                  {copy.screens[screen]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {PRO_SCREENS.map((screen) => (
            <TabsContent key={screen} value={screen} className="m-0">
              {failed === screen ? (
                <div className="flex h-[min(75dvh,720px)] flex-col items-center justify-center gap-md p-lg text-center">
                  <p className="text-md font-medium text-text-primary">{copy.screens[screen]}</p>
                  <ExplorePro lang={lang} copy={copy} />
                </div>
              ) : (
                <iframe
                  src={`${proHref(lang, `/render/screens/${screen}`)}?theme=${mode}`}
                  title={copy.screens[screen]}
                  loading="lazy"
                  className="block h-[min(75dvh,720px)] w-full rounded-b-container"
                  onLoad={(event) => {
                    try {
                      if (!event.currentTarget.contentDocument?.querySelector("[data-render]")) setFailed(screen)
                    } catch {
                      setFailed(screen)
                    }
                  }}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      <ExplorePro lang={lang} copy={copy} />
    </div>
  )
}
```

The beam sits on the frame container, never on the iframe or a control, as the effects rules ask.

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs -- test/home-pro.test.tsx`. Expected: PASS (3 tests).

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): theme playground and live Pro screens on the homepage"`

---

### Task 15: Assemble the homepage

**Files:**

- Modify: `apps/docs/components/home-page.tsx` (replace), `apps/docs/app/[lang]/page.tsx`
- Test: `apps/docs/test/docs-pages.test.tsx` (replace `describe("home page")`)

**Interfaces:**

- Consumes: everything from Tasks 9 to 14; `proZoneEnabled` (Task 2); `Accordion*` from the registry.
- Produces: `HomePage({ lang: Lang; tokenNames: ReadonlySet<string>; proZone?: boolean })`.

- [ ] **Step 1: Write the failing tests.** In `apps/docs/test/docs-pages.test.tsx`, add `h1Text` to the `@/lib/docs/home` import, and replace the whole `describe("home page", ...)` block with:

```tsx
describe("home page", () => {
  const page = (lang: "en" | "vi", proZone = false) =>
    renderToStaticMarkup(<HomePage lang={lang} tokenNames={tokenNames()} proZone={proZone} />)
  const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"')

  test("sections follow the plan: hero, compare, inside, theme, Pro, guides, FAQ, banner", () => {
    const c = homeCopy("en")
    const t = text(page("en"))
    const order = [h1Text(c), c.intro.title, c.inside.title, c.playground.title, c.pro.title, c.guides.title, c.faq.title].map((s) => t.indexOf(s))
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(t.lastIndexOf(h1Text(c))).toBeGreaterThan(t.indexOf(c.faq.title))
  })

  test("each section after the hero has an eyebrow and a labelled h2", () => {
    const html = page("en")
    for (const id of ["compare", "inside", "theme", "pro", "guides", "faq", "final"])
      expect(html, id).toMatch(new RegExp(`<section[^>]*aria-labelledby="${id}"`))
  })

  test("six FAQ questions, the last about free and Pro", () => {
    const t = text(page("en"))
    const questions = homeCopy("en").faq.items.map((item) => item.q)
    expect(questions).toHaveLength(6)
    for (const q of questions) expect(t, q).toContain(q)
    expect(questions.at(-1)).toBe("What's free and what's Pro?")
  })

  test("Works with stays out until its flag is on", () => {
    expect(page("en")).not.toContain("Works with Cursor")
  })

  test("effects are attributes only; nothing loads without the Pro zone", () => {
    const html = page("en")
    expect(html.match(/data-aurora=""/g)).toHaveLength(2)
    expect(html.match(/data-shimmer=""/g)).toHaveLength(1)
    expect(html).toContain('data-beam=""')
    expect(html).toContain('data-glow=""')
    expect(html).not.toContain("<link")
    expect(html).not.toContain("<iframe")
  })

  test("Vietnamese uses the Vietnamese hero, buttons and links", () => {
    const html = page("vi")
    expect(text(html)).toContain(h1Text(homeCopy("vi")))
    expect(html).toMatch(/<a[^>]*href="\/vi\/docs\/installation"[^>]*>Bắt đầu<\/a>/)
    expect(html).toMatch(/<a[^>]*href="\/vi\/components"[^>]*>Xem components<\/a>/)
    expect(html).toContain('href="/pro/vi"')
  })

  test("may name Pro, never a price or 'best'", () => {
    for (const lang of locales) expect(text(page(lang)), lang).not.toMatch(/\$\d|\d+\s?(usd|đ)\b|\bbest\b/i)
  })

  test("the live demo is built from real components", () => {
    const html = page("en")
    for (const slot of ["card", "field", "input", "switch", "table", "badge", "dialog-trigger"]) expect(html, slot).toContain(`data-slot="${slot}`)
    expect(html).toMatch(/<button[^>]*role="switch"[^>]*data-slot="switch" data-size="md"/)
  })

  test("title and description are the plan's, and the Open Graph title is the H1", async () => {
    const { generateMetadata } = await import("@/app/[lang]/page")
    for (const lang of locales) {
      const meta = await generateMetadata({ params: Promise.resolve({ lang }) })
      expect(meta.title).toBe(getDictionary(lang).titles.home)
      expect(meta.description).toBe(getDictionary(lang).titles.homeDescription)
      expect(meta.openGraph?.title).toBe(h1Text(homeCopy(lang)))
    }
  })
})
```

Delete any other test in this file that still reads `homeCopy(...).demo`, `.agents`, `.cta`, `h1` as a string or calls `homeDoc(lang, components.length, ...)` (`rg -n "\.agents|\.cta\b|\.demo\b|homeDoc\(" apps/docs/test`), and replace a remaining `homeDoc` call with `homeDoc(lang, { getStarted: "Get started" })`.

- [ ] **Step 2: Run, verify it fails.** Run: `npm test -w @werewolf-ui/docs -- test/docs-pages.test.tsx`. Expected: FAIL (the old `HomePage` reads removed copy fields).

- [ ] **Step 3: Implement.** Replace `apps/docs/components/home-page.tsx`:

```tsx
import type * as React from "react"
import Link from "next/link"
import { IconChevronRight } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/ui/accordion"
import { Button } from "@/registry/werewolf/ui/button"
import { Inline } from "@/components/doc-view"
import { getDictionary } from "@/lib/dictionaries"
import { h1Text, homeCopy, worksWithEnabled } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { CompareSlider } from "./home/compare-slider"
import { GenericScreen, WerewolfScreen } from "./home/compare-screens"
import { Hero } from "./home/hero"
import { InsideBento } from "./home/inside-bento"
import { ProEffects } from "./home/pro-effects"
import { ProScreens } from "./home/pro-screens"
import { Reveal } from "./home/reveal"
import { ThemePlayground } from "./home/theme-playground"

function Section({
  id,
  eyebrow,
  title,
  text,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  text?: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="border-t border-border">
      <Reveal className="mx-auto flex w-full max-w-6xl flex-col gap-xl px-md py-4xl md:px-xl">
        <div className="flex flex-col gap-sm">
          <p className="flex items-center gap-xs text-sm font-medium text-text-secondary">
            {eyebrow}
            <IconChevronRight size={16} aria-hidden className="text-icon-secondary" />
          </p>
          <h2 id={id} className="max-w-3xl text-heading-2">
            {title}
          </h2>
          {text && <p className="max-w-2xl text-md text-text-secondary">{text}</p>}
        </div>
        {children}
      </Reveal>
    </section>
  )
}

export function HomePage({ lang, tokenNames, proZone = false }: { lang: Lang; tokenNames: ReadonlySet<string>; proZone?: boolean }) {
  const dict = getDictionary(lang)
  const c = homeCopy(lang)
  const inline = (text: string) => <Inline text={text} lang={lang} tokenNames={tokenNames} />
  return (
    <main className="flex flex-col pl-safe-left pr-safe-right">
      <ProEffects enabled={proZone} />
      <Hero lang={lang} copy={c} />

      {worksWithEnabled() && (
        <p className="border-t border-border px-md py-lg text-center text-sm text-text-secondary">{c.worksWith}</p>
      )}

      <Section id="compare" eyebrow={c.intro.eyebrow} title={c.intro.title} text={c.intro.text}>
        <CompareSlider before={<GenericScreen copy={c.demoUi.card} />} after={<WerewolfScreen copy={c.demoUi.card} />} labels={c.intro} />
      </Section>

      <Section id="inside" eyebrow={c.inside.eyebrow} title={c.inside.title}>
        <InsideBento lang={lang} copy={c.inside} tokenNames={tokenNames} />
      </Section>

      <Section id="theme" eyebrow={c.playground.eyebrow} title={c.playground.title} text={c.playground.text}>
        <ThemePlayground dict={dict} copy={c.demoUi} />
      </Section>

      <Section id="pro" eyebrow={c.pro.eyebrow} title={c.pro.title} text={c.pro.text}>
        <ProScreens lang={lang} enabled={proZone} copy={c.pro} />
      </Section>

      <Section id="guides" eyebrow={c.guides.eyebrow} title={c.guides.title}>
        <ul className="grid gap-lg md:grid-cols-3">
          {c.guides.cards.map((card) => (
            <li key={card.href}>
              <Link
                href={localePath(lang, card.href)}
                className="flex h-full flex-col gap-xs rounded-container border border-border bg-background-surface p-lg outline-hidden transition-control duration-fast ease-standard hover:overlay-hover focus-visible:focus-ring"
              >
                <span className="flex items-center justify-between text-md font-medium text-text-primary">
                  {card.title}
                  <IconChevronRight size={16} aria-hidden className="text-icon-secondary" />
                </span>
                <span className="text-sm text-text-secondary">{card.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="faq" eyebrow={c.faq.eyebrow} title={c.faq.title}>
        <Accordion headingLevel={3} className="max-w-3xl">
          {c.faq.items.map((item, index) => (
            <AccordionItem key={item.q} value={`q${index}`}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>
                <p className="text-text-secondary">{inline(item.a)}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <section
        aria-labelledby="final"
        data-aurora=""
        data-grain=""
        data-effect-palette="aurora"
        className="relative isolate border-t border-border px-md pt-4xl pb-[calc(var(--spacing-5xl)*2)] text-center md:px-xl"
      >
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-lg">
          <h2 id="final" className="text-heading-1">
            {h1Text(c)}
          </h2>
          <Button asChild size="lg" variant="glossy">
            <Link href={localePath(lang, "/docs/installation")} data-glow="">
              {c.banner.cta}
            </Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
```

The FAQ answers render once open; closed Accordion content is not in the server markup, so the FAQ test checks the questions only.

Update `apps/docs/app/[lang]/page.tsx`:

```tsx
import type { Metadata } from "next"

import { HomePage } from "@/components/home-page"
import { getDictionary } from "@/lib/dictionaries"
import { tokenNames } from "@/lib/docs"
import { h1Text, homeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { proZoneEnabled } from "@/lib/pro-zone"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const { titles } = getDictionary(lang)
  return pageMetadata({ lang, path: "/", title: titles.home, description: titles.homeDescription, ogTitle: h1Text(homeCopy(lang)) })
}

export default async function Home({ params }: Props) {
  const lang = (await params).lang as Lang
  return <HomePage lang={lang} tokenNames={tokenNames()} proZone={proZoneEnabled()} />
}
```

- [ ] **Step 4: Run, verify pass.** Run: `npm test -w @werewolf-ui/docs` then `npm run typecheck -w @werewolf-ui/docs`. Expected: every docs test passes and no type errors. Fix the FAQ question assertion if the escaped apostrophe form differs: the intent is that each of the six questions appears in the markup.

- [ ] **Step 5: Commit.** `git add -A apps/docs && git commit -m "feat(docs): assemble the redesigned homepage"`

---

### Task 16: Rules, decisions and status

**Files:**

- Modify: `docs/DECISIONS.md` (append), `DESIGN.md` (principle 6), `AGENTS.md` (status rows), `docs/specs/2026-10-21-homepage-redesign-design.md` (alignment)
- Test: `npm test` (`no-references`, em dash checks)

- [ ] **Step 1: Append to `docs/DECISIONS.md`:**

```markdown
## 2026-10-21: Homepage redesign and shared site header (Joey; pending review)

- The homepage follows the 2026-10-16 copy with a hero copy-prompt box, a before and after slider, a bento of live demos, a theme playground, a Pro section, guides, a FAQ and a closing banner. Spec: [docs/specs/2026-10-21-homepage-redesign-design.md](specs/2026-10-21-homepage-redesign-design.md).
- Principle 6 exception, homepage only: decorative effects are allowed when they come from the Pro zone (`/pro/effects.css`, `/pro/effects.js`) and follow the Pro effects rules. The docs only write the `data-*` attributes. Without `WEREWOLF_PRO_ORIGIN` no effect loads and the page stays complete. Registry components and docs pages keep principle 6.
- The homepage may mention Pro and the pre-sale. It still shows no price and claims no "best". This closes the 2026-10-19 open item.
- One header for every page: Docs, Components, Pro, then search, GitHub, Sign in or account, and one call to action. Features leaves the header and stays in the footer. Search moves from the docs sidebar to the header and covers docs pages and components.
- Mode, theme and language move to the sidebar footer (docs, components, Pro library) and a new site footer. The homepage playground keeps mode inline and opens the Theme panel from Customize.
- First visit to `/`: a saved language wins, then a request from Vietnam, then a browser that asks for Vietnamese first; everyone else gets English. Deeper paths keep their language.
- Account state comes from `/pro/api/auth/get-session` and `/pro/api/access` on the same origin, behind `NEXT_PUBLIC_PRO_ACCOUNTS=1`.
```

- [ ] **Step 2: Edit `DESIGN.md` principle 6.** After "...may raise the one main action of a view with a sheen and a shadow." append: " A second exception (2026-10-21): the docs homepage may show decorative effects loaded from the Pro zone, under the Pro effects rules; see docs/DECISIONS.md."

- [ ] **Step 3: Edit `AGENTS.md` status table.** Add one row:

```markdown
| Homepage redesign, shared header (search, account, one CTA), sidebar and site footer preferences, first-visit language by region | Pending review | `apps/docs/components/home/`, `apps/docs/components/site-header.tsx`, `apps/docs/proxy.ts`, [docs/specs/2026-10-21-homepage-redesign-design.md](docs/specs/2026-10-21-homepage-redesign-design.md) |
```

- [ ] **Step 4: Align the spec** (`docs/specs/2026-10-21-homepage-redesign-design.md`) with what was built:
  - Section 5 row: "inline controls for mode, accent, gray tint and radius" becomes "the mode switch inline and Customize, which opens the Theme panel (accent, gray tint, radius)".
  - Section 4 CLI cell: "a terminal that types the init command once in view" becomes "a terminal whose lines appear one after another once in view".
  - Fallbacks table, JavaScript disabled row: "slider shows the Werewolf side; FAQ items are open details" becomes "slider shows both halves at the middle; FAQ shows the questions".
  - "One header source": the header becomes slot-based in `apps/docs/components/site-header.tsx` (`account`, `cta`); sharing it with the Pro app is the Pro plan's first task.

- [ ] **Step 5: Run and commit.** Run: `npm test` and `rg -n "\x{2014}" docs/DECISIONS.md DESIGN.md AGENTS.md docs/specs/2026-10-21-homepage-redesign-design.md docs/plans/2026-10-21-homepage-redesign.md`. Expected: all tests pass, rg prints nothing. `git commit -am "docs: record the homepage redesign decisions and status"`

---

### Task 17: Verification

- [ ] **Step 1: Full local gate.** Run in order: `npm run build:cli`, `npm test`, `npm run typecheck -w @werewolf-ui/docs`, `npm run build -w @werewolf-ui/docs`. Expected: all green. Record the test count for the PR body.
- [ ] **Step 2: Comment gate.** After merging the latest `origin/main`, run the comment check that the local push hook uses, against `origin/main`. Expected: no findings.
- [ ] **Step 3: Browser QA without the Pro zone** (`npm run dev`, http://localhost:3100): homepage EN and VI at 375px and 1440px, dark and light, reduced motion on and off, keyboard only (skip link, header, search Cmd+K, copy prompt, agent toggle, compare slider arrows and Home/End, FAQ, footer). Confirm: no effects, no account slot, Pro section shows the static list, nothing overlaps, header is clear over the hero and turns to the material on scroll.
- [ ] **Step 4: Browser QA with the Pro zone** (Pro app on port 3200 with the Pro plan's assets; `WEREWOLF_PRO_ORIGIN=http://localhost:3200 NEXT_PUBLIC_PRO_ACCOUNTS=1 npm run dev`): effects render and freeze under reduced motion; spotlight follows the pointer on a mouse; Pro tabs load screens and follow the mode; Sign in goes to `/pro/login?next=...`; signed in shows the avatar menu; Sign out returns signed out; stop the Pro app and confirm the slot disappears and the Pro frames fall back.
- [ ] **Step 5: First-visit language.** `curl -sI -H "x-vercel-ip-country: VN" http://localhost:3100/` shows `307` to `/vi`; with `accept-language: vi` the same; with neither, `200`. Deep path with VN stays English.
- [ ] **Step 6: Contrast spot check** of every text over aurora, spotlight and the compare halves in both modes with the default seed and `tokens/fixtures/seed.violet.json` (Theme panel accent `#7c5cff`).
- [ ] **Step 7: Draft PR.** Body: what changed, test count, typecheck and build results, the open copy items, "Stacked: needs the Pro plan for effects, accounts and frames; works without it", and "Do not merge before Chief of Staff review".

---

## Pro contract (separate plan in `werewolf-pro`, not in this repository)

This plan only relies on these, all on the same origin:

| Path | Method | Response |
| --- | --- | --- |
| `/pro/effects.css` | GET | The built effects stylesheet (all `data-aurora`, `data-beam`, `data-glow`, `data-shimmer`, `data-grain`, `data-spotlight`, `data-effect-palette` rules) |
| `/pro/effects.js` | GET | ES module exporting `trackSpotlight(element: HTMLElement): () => void` |
| `/pro/api/auth/get-session` | GET | `{ user: { email: string } }` or `null`; 404 when accounts are off |
| `/pro/api/access` | GET | `{ access: boolean }`; 404 when off, 503 on failure (exists today) |
| `/pro/api/auth/sign-out` | POST | Ends the session (exists today) |
| `/pro/login?next=<path>` | GET | Returns to `next` after sign-in, same-origin paths only |
| `/pro[/vi]/render/screens/<slug>?theme=light\|dark` | GET | The bare screen with a `[data-render]` root (exists today) |

The Pro plan also moves its header to the slot-based layout above (Docs, Components, Pro, search, account, one CTA), adds the sidebar footer and site footer, and applies the first-visit language rule to `/pro`.
