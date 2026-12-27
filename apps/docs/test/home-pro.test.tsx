// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ProScreens, SHOWCASE_STEP } from "@/components/home/zone-screens"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const pro = (lang: "en" | "vi", enabled: boolean) => (
  <ProScreens lang={lang} enabled={enabled} copy={homeCopy(lang).pro} />
)

describe("Pro showcase", () => {
  test("a dark panel with the Available badge, Explore Templates, and the four screens as tabs", () => {
    const html = renderToStaticMarkup(pro("en", false))
    expect(html).toMatch(/<div data-slot="pro-screens" data-theme="dark"/)
    expect(html).toContain("Available")
    expect(html).toMatch(/<a[^>]*href="\/pro"[^>]*>Explore Templates<\/a>/)
    const tabs = [
      ...html.matchAll(/<button[^>]*role="tab"[^>]*aria-selected="(true|false)"[^>]*>([\s\S]*?)<\/button>/g),
    ]
    expect(tabs).toHaveLength(4)
    expect(tabs.map((t) => t[1])).toEqual(["true", "false", "false", "false"])
    for (const [i, title] of ["File browser", "Cash flow", "Task board", "Effects"].entries())
      expect(tabs[i][2]).toContain(title)
    expect(html).toContain('role="tabpanel"')
    expect(html).toContain('aria-orientation="horizontal"')
  })

  test("without the zone: every screen is a screenshot of the Pro screen, only the first one shown", () => {
    const html = renderToStaticMarkup(pro("en", false))
    expect(html).not.toContain("<iframe")
    const screens = [...html.matchAll(/<div data-screen="([a-z-]+)"( aria-hidden="true" inert="")?/g)]
    expect(screens.map((m) => m[1])).toEqual(["files", "cash-health", "board", "effects"])
    expect(screens.map((m) => Boolean(m[2]))).toEqual([false, true, true, true])
    expect(
      [...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map(
        (m) => decodeURIComponent(m[1]).match(/media\/([a-z-]+)\.webp/)![1],
      ),
    ).toEqual(["files", "cash-health", "board"])
    expect(renderToStaticMarkup(pro("vi", false))).toMatch(/media(\/|%2F)files\.webp/)
  })

  test("the last item is the effects board: six effects by their Pro attributes, never a frame", () => {
    const html = renderToStaticMarkup(pro("en", true))
    const board = html.slice(html.indexOf('data-slot="pro-effects"'))
    expect([...board.matchAll(/data-effect="([a-z]+)"/g)].map((m) => m[1])).toEqual([
      "aurora",
      "shimmer",
      "glow",
      "spotlight",
      "magnetic",
      "grain",
    ])
    for (const attr of [
      'data-aurora=""',
      'data-shimmer=""',
      'data-glow=""',
      'data-track-spotlight=""',
      'data-pro-motion="magnetic"',
      'data-grain=""',
    ])
      expect(board, attr).toContain(attr)
    expect(board).not.toContain("The effects play with Templates.")
    expect(renderToStaticMarkup(pro("en", false))).toContain("The effects play with Templates.")
  })

  test("the progress bar times each screen and is drawn only under the current one", () => {
    const html = renderToStaticMarkup(pro("vi", false))
    expect(html.match(/data-slot="pro-progress"/g)).toHaveLength(1)
    expect(html).toContain(`animation-duration:${SHOWCASE_STEP}ms`)
    expect(html).toContain("1 / 4")
  })

  test("never an iframe, with the zone on or off, in either language", () => {
    for (const lang of ["en", "vi"] as const)
      for (const enabled of [true, false]) expect(renderToStaticMarkup(pro(lang, enabled)), `${lang} ${enabled}`).not.toContain("<iframe")
  })

  test("each screen is its screenshot under a link to that screen on the Pro site, named from the screen", () => {
    for (const [lang, prefix] of [
      ["en", "/pro"],
      ["vi", "/pro/vi"],
    ] as const) {
      const names = (["files", "cash-health", "board"] as const).map((screen) => homeCopy(lang).pro.screens[screen])
      for (const enabled of [true, false]) {
        const html = renderToStaticMarkup(pro(lang, enabled))
        ;(["files", "cash-health", "board"] as const).forEach((screen, i) => {
          const block = html.match(new RegExp(`<div data-screen="${screen}"[\\s\\S]*?(?=<div data-screen=|$)`))![0]
          expect(decodeURIComponent(block.match(/<img[^>]*src="([^"]+)"/)![1]), screen).toContain(`media/${screen}.webp`)
          const link = block.match(/<a [^>]*>/)![0]
          expect(link).toContain(`href="${prefix}/screens/${screen}"`)
          expect(link).toContain(`aria-label="${lang === "en" ? `Open ${names[i]} in Templates` : `Mở ${names[i]} trong Templates`}"`)
          expect(link).toContain("focus-visible:focus-ring")
          expect(link).toContain("hover:overlay-hover")
        })
      }
    }
  })

  test("a screen that is not shown is inert, so its link is not in the tab order", () => {
    const html = renderToStaticMarkup(pro("en", false))
    const hidden = [...html.matchAll(/<div data-screen="(cash-health|board)" aria-hidden="true" inert="" /g)]
    expect(hidden).toHaveLength(2)
    expect(html).toMatch(/<div data-screen="files" class=/)
  })

  test("the effects board does not link anywhere and is the same with the zone on or off", () => {
    const board = (enabled: boolean) => {
      const html = renderToStaticMarkup(pro("en", enabled))
      return html.slice(html.indexOf('data-slot="pro-effects"'))
    }
    expect(board(true)).not.toContain("<a ")
    expect(board(false)).toContain("The effects play with Templates.")
    expect(board(true)).not.toContain("The effects play with Templates.")
  })

  test("clicking a tab or pressing the arrow keys changes the screen", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(pro("en", false)))
      const tabs = () => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      await act(async () => tabs()[2].click())
      expect(tabs()[2].getAttribute("aria-selected")).toBe("true")
      expect(container.querySelector('[data-screen="board"]')!.hasAttribute("inert")).toBe(false)
      await act(async () => tabs()[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })))
      expect(tabs()[3].getAttribute("aria-selected")).toBe("true")
      expect(document.activeElement).toBe(tabs()[3])
      await act(async () => tabs()[3].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })))
      expect(tabs()[0].getAttribute("aria-selected")).toBe("true")
      await act(async () => root.unmount())
    } finally {
      container.remove()
    }
  })
})

describe("Pro tabs across the top", () => {
  test("the tab list comes before the panel, in a grid of two columns on a phone and four from lg, progress on the bottom edge", () => {
    const html = renderToStaticMarkup(pro("en", false))
    const list = html.indexOf('role="tablist"')
    expect(list).toBeGreaterThan(-1)
    expect(list).toBeLessThan(html.indexOf('role="tabpanel"'))
    const open = html.slice(html.lastIndexOf("<div", list), html.indexOf(">", list))
    expect(open).toContain("grid-cols-2")
    expect(open).toContain("lg:grid-cols-4")
    expect(open).not.toContain("overflow-x-auto")
    expect(html).toMatch(/data-slot="pro-progress"/)
    expect(html).toContain("inset-x-md bottom-0")
    expect(html).not.toContain("inset-x-md top-0")
  })

  test("clicking a tab stops auto-advance, while hovering does not pause it", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(pro("en", false)))
      const panel = container.querySelector('[data-slot="pro-screens"]')!
      const bar = () => container.querySelector<HTMLElement>('[data-slot="pro-progress"]')!
      expect(bar().className).toContain("animate-[pro-progress_linear_forwards]")
      await act(async () => {
        panel.dispatchEvent(new Event("pointerenter", { bubbles: true }))
      })
      expect(bar().className).toContain("animate-[pro-progress_linear_forwards]")
      const tabs = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      await act(async () => tabs[1].click())
      expect(bar().className).not.toContain("animate-[pro-progress_linear_forwards]")
      await act(async () => root.unmount())
    } finally {
      container.remove()
    }
  })

  test("Right, Left, Home and End move between the tabs and wrap", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () => root.render(pro("en", false)))
      const tabs = () => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      const press = async (key: string) =>
        act(async () => {
          document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
        })
      tabs()[0].focus()
      await press("ArrowLeft")
      expect(tabs()[3].getAttribute("aria-selected")).toBe("true")
      await press("ArrowRight")
      expect(tabs()[0].getAttribute("aria-selected")).toBe("true")
      await press("End")
      expect(tabs()[3].getAttribute("aria-selected")).toBe("true")
      await press("Home")
      expect(tabs()[0].getAttribute("aria-selected")).toBe("true")
      expect(document.activeElement).toBe(tabs()[0])
      await act(async () => root.unmount())
    } finally {
      container.remove()
    }
  })
})
