// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CopyPrompt } from "@/components/home/copy-prompt"
import { Hero } from "@/components/home/hero"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("hero", () => {
  const html = renderToStaticMarkup(<Hero lang="en" copy={homeCopy("en")} />)

  test("one h1 with the shimmer phrase in a selection box, the subhead and both calls to action", () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1]
    expect(h1.replace(/<[^>]+>/g, "")).toBe("Ship apps that look designed from the first prompt.")
    expect(h1).toMatch(/<span data-slot="hero-selection"[^>]*><span data-shimmer="">designed<\/span>/)
    expect(html).toContain("Your AI agent writes the code. Werewolf keeps every screen consistent.")
    expect(html).toMatch(/<a[^>]*href="\/docs\/installation"[^>]*>Get Started<\/a>/)
    // No glow behind the calls to action (Joey, 2026-10-31); the glow lives only on the Pro effects board.
    expect(html).not.toContain('data-glow=""')
    expect(html).toMatch(/<a[^>]*href="\/components"[^>]*>Browse components<\/a>/)
    // The copy-prompt lives in the setup section; the measured specimen is gone.
    expect(html).not.toContain('data-slot="copy-prompt"')
    expect(html).not.toContain("npx werewolf-ui init")
    expect(html).not.toContain('data-slot="hero-specimen"')
  })

  test("Works with sits right under the buttons as a labelled list of plain names", () => {
    const block = html.match(/<div data-slot="hero-works-with"[\s\S]*?<\/ul>/)![0]
    expect(html.indexOf("hero-works-with")).toBeGreaterThan(html.indexOf("Browse components"))
    expect(block).toContain(`aria-label="${homeCopy("en").worksWith.label}"`)
    expect(block.match(/<li/g)).toHaveLength(homeCopy("en").worksWith.agents.length)
    expect(block).not.toContain("<img")
  })

  test("the selection box is a blue box with a square, decorative handle on each corner", () => {
    const box = html.match(/<span data-slot="hero-selection" class="([^"]*)">([\s\S]*?)<\/span><\/span>/)!
    for (const cls of ["border-border-blue", "bg-background-blue", "relative", "inline-block"]) expect(box[1]).toContain(cls)
    const handles = [...box[0].matchAll(/<span aria-hidden="true" class="([^"]*)"><\/span>/g)].map((m) => m[1])
    expect(handles).toHaveLength(4)
    for (const handle of handles) expect(handle).toContain("size-2")
    // Not italic: the phrase keeps the headline's face.
    expect(box[0]).not.toContain("italic")
  })

  test("the hero is one inset, rounded panel on a sunken canvas with no aurora or grain, text left from lg", () => {
    expect(html).toMatch(/<section[^>]*class="px-sm pb-sm md:px-lg md:pb-lg lg:px-xl lg:pb-xl/)
    const panel = html.match(/<div data-slot="hero-panel"[^>]*>/)![0]
    expect(panel).toContain("rounded-page")
    expect(panel).toContain("bg-background-sunken")
    expect(panel).toMatch(/lg:min-h-\[calc\(100dvh-/)
    for (const attr of ["data-aurora", "data-grain", "data-effect-palette"]) expect(html, attr).not.toContain(attr)
    expect(html).not.toContain("hero-grid")
    expect(html).not.toContain("hero-blueprint")
    expect(html).toMatch(/data-slot="hero-content"[^>]*class="[^"]*items-center[^"]*text-center[^"]*lg:items-start[^"]*lg:text-start/)
    expect(html).toMatch(/<h1[^>]*class="[^"]*font-display[^"]*text-display-1/)
  })

  test("rulers frame the canvas: decorative, from md, ticks every 100px with a mono tertiary number", () => {
    const rulers = html.match(/<div data-slot="hero-rulers"[^>]*>/)![0]
    expect(rulers).toContain('aria-hidden="true"')
    expect(rulers).toContain("hidden md:block")
    expect(html).toContain('data-slot="hero-ruler-x"')
    expect(html).toContain('data-slot="hero-ruler-y"')
    const numbers = [...html.matchAll(/<span style="[^"]*" class="[^"]*font-mono text-xs[^"]*text-text-tertiary[^"]*">(\d+)<\/span>/g)].map((m) => m[1])
    expect(numbers.slice(0, 3)).toEqual(["0", "100", "200"])
    expect(html.indexOf("hero-rulers")).toBeLessThan(html.indexOf("hero-content"))
  })

  test("the soft light behind the canvas uses background tokens only", () => {
    const backdrop = html.match(/<div data-slot="hero-backdrop" aria-hidden="true"[\s\S]*?<\/div><\/div>/)![0]
    expect(backdrop).toContain('data-slot="hero-spotlight"')
    expect(backdrop).not.toMatch(/#[0-9a-f]{3,8}"|rgb\(/i)
  })

  test("the stage is a hidden chat above an app frame holding the six block places, then the phone row", () => {
    const stage = html.slice(html.indexOf('data-slot="hero-stage"'))
    expect(stage).toContain("Build a CRM dashboard for my contacts.".split(" ")[0])
    expect(stage.match(/data-slot="hero-chat-word"/g)).toHaveLength("Build a CRM dashboard for my contacts.".split(" ").length)
    expect(html).toMatch(/<div data-slot="hero-chat"[^>]*aria-hidden="true"/)
    expect(html).toMatch(/<div data-slot="hero-frame" aria-hidden="true" inert=""/)
    expect(stage.match(/data-slot="hero-frame-slot"/g)).toHaveLength(6)
    expect(stage.indexOf("hero-chat")).toBeLessThan(stage.indexOf("hero-frame"))
    expect(stage.indexOf("hero-frame")).toBeLessThan(stage.indexOf("hero-cards"))
    // The frame floats on the canvas.
    expect(html.match(/<div data-slot="hero-frame"[^>]*class="([^"]*)"/)![1]).toMatch(/bg-background-surface[^"]*shadow-med|shadow-med[^"]*bg-background-surface/)
    // Reduced motion shows everything at once: every motion class is motion-safe only.
    expect(stage).not.toMatch(/(?<!motion-safe:)starting:(opacity|translate)/)
  })

  test("Vietnamese hero keeps the comma after the phrase on the phrase's line", () => {
    const vi_ = renderToStaticMarkup(<Hero lang="vi" copy={homeCopy("vi")} />)
    expect(vi_).toContain('href="/vi/docs/installation"')
    expect(vi_).toMatch(/<span class="whitespace-nowrap"><span data-slot="hero-selection"[\s\S]*?có designer[\s\S]*?<\/span><\/span>,<\/span>/)
    expect(vi_.match(/data-slot="hero-chat-word"/g)).toHaveLength(homeCopy("vi").chat.prompt.split(" ").length)
    expect(vi_).toContain("Xong")
  })
})

describe("copy prompt", () => {
  let clipboard: PropertyDescriptor | undefined
  beforeEach(() => {
    clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard")
  })
  afterEach(() => {
    if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard)
    else Reflect.deleteProperty(navigator, "clipboard")
    document.body.replaceChildren()
  })

  const stubClipboard = (writeText: (text: string) => Promise<void>) =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    })

  const mount = async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<CopyPrompt copy={homeCopy("en").prompt} />))
    const text = () => container.querySelector('[data-slot="prompt-text"]')!.textContent!
    const button = (label: string) => [...container.querySelectorAll("button")].find((b) => b.textContent === label)!
    const status = () => container.querySelector('[role="status"]')!.textContent
    return { root, text, button, status }
  }

  test("picking an agent fills its id and Copy writes the exact prompt", async () => {
    const writeText = vi.fn(async () => {})
    stubClipboard(writeText)
    const { root, text, button, status } = await mount()
    expect(text()).toContain("--agent claude")
    await act(async () => button("Cursor").click())
    expect(text()).toContain("--agent cursor")
    await act(async () => {
      button("Copy prompt").click()
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })
    expect(writeText).toHaveBeenCalledWith(text())
    expect(status()).toBe("Copied")
    await act(async () => root.unmount())
  })

  test("each agent tab shows its 16px logo next to the name, and Other is text only", async () => {
    const { root } = await mount()
    const tabs = [...document.querySelectorAll('[data-slot="copy-prompt"] [role="radio"], [data-slot="copy-prompt"] button[data-state]')]
    const marks = tabs.map((tab) => {
      const logo = tab.querySelector('[data-slot="logo"]')
      return logo ? [logo.getAttribute("data-name"), logo.getAttribute("data-size"), logo.getAttribute("aria-hidden")] : null
    })
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Claude Code", "Cursor", "Copilot", "Windsurf", "Gemini CLI", "Cline", "Other"])
    expect(marks).toEqual([
      ...["claude", "cursor", "copilot", "windsurf", "gemini", "cline"].map((name) => [name, "sm", "true"]),
      null,
    ])
    for (const tab of tabs.slice(0, 6)) expect(tab.querySelector('[data-slot="logo"]')!.className).toContain("size-4")
    await act(async () => root.unmount())
  })

  test("a rejected clipboard write selects the prompt and announces the fallback", async () => {
    stubClipboard(vi.fn(async () => Promise.reject(new Error("denied"))))
    const { root, text, button, status } = await mount()
    await act(async () => button("Copy prompt").click())
    expect(status()).toBe("Copy failed. The prompt is selected, press Cmd+C or Ctrl+C.")
    expect(window.getSelection()!.toString()).toBe(text())
    await act(async () => root.unmount())
  })
})
