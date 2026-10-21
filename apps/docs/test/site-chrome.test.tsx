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
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.github.com/repos/joeynguyen1412/werewolf-ui",
      expect.objectContaining({
        headers: { accept: "application/vnd.github+json" },
        next: { revalidate: 3600 },
        signal: expect.any(AbortSignal),
      }),
    )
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

  test("dismissing still closes the bar when storage is blocked", async () => {
    document.documentElement.removeAttribute("data-presale-dismissed")
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<PresaleBar lang="en" dict={en.presale} />))
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!.click())
    expect(setItem).toHaveBeenCalled()
    expect(document.documentElement.getAttribute("data-presale-dismissed")).toBe(PRESALE_VERSION)
    expect(container.querySelector('[data-slot="presale-bar"]')).toBeNull()
    await act(async () => root.unmount())
    setItem.mockRestore()
  })

  test("the head script restores the dismissal before paint", () => {
    expect(prefsScript).toContain(`localStorage.getItem("${PRESALE_KEY}")`)
    expect(prefsScript).toContain("data-presale-dismissed")
  })
})
