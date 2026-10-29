// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CopyPrompt } from "@/components/home/copy-prompt"
import { Hero } from "@/components/home/hero"
import { contrastRatio } from "@/components/home/hero-specimen"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("hero", () => {
  const html = renderToStaticMarkup(<Hero lang="en" copy={homeCopy("en")} />)

  test("one h1 with the shimmer phrase, the subhead and both calls to action, nothing else in text", () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(
      /<h1[^>]*>Ship apps that look <span data-shimmer="">designed<\/span> from the first prompt\.<\/h1>/,
    )
    expect(html).toContain("Your AI writes the code. Werewolf makes it look right.")
    expect(html).toMatch(
      /<a[^>]*href="\/docs\/installation"[^>]*data-glow=""[^>]*>Get Started<\/a>|<a[^>]*data-glow=""[^>]*href="\/docs\/installation"[^>]*>Get Started<\/a>/,
    )
    expect(html).toMatch(/<a[^>]*href="\/components"[^>]*>Browse components<\/a>/)
    // The copy-prompt and the terminal line moved to the setup section; the badge (a meta pill) is gone.
    expect(html).not.toContain('data-slot="copy-prompt"')
    expect(html).not.toContain("npx werewolf-ui@latest init")
    expect(html).not.toContain('data-slot="badge"')
  })

  test("the hero is one inset, rounded panel carrying the aurora and grain; the specimen is decorative and inert", () => {
    expect(html).toMatch(/<section[^>]*class="p-sm md:p-lg lg:p-xl"/)
    expect(html).toMatch(/<div data-slot="hero-panel" data-aurora="" data-grain=""[^>]*class="[^"]*rounded-page/)
    expect(html).toMatch(/data-slot="hero-panel"[^>]*lg:min-h-\[calc\(100dvh-/)
    expect(html).toMatch(/<div[^>]*data-slot="hero-specimen"[^>]*aria-hidden="true"[^>]*inert=""/)
    expect(html).not.toContain('data-slot="hero-tile"')
  })

  test("the H1 uses the display face; the specimen is a real lg Button labelled with its tokens", () => {
    expect(html).toMatch(/<h1[^>]*class="[^"]*font-display[^"]*text-display-1/)
    const specimen = html.slice(html.indexOf('data-slot="hero-specimen"'))
    expect(specimen).toMatch(/<button[^>]*data-slot="button"[^>]*data-size="lg"[^>]*>Save changes<\/button>/)
    for (const token of ["size-element-lg", "radius-element", "spacing-lg", "text-on-accent", "text-secondary"])
      expect(specimen, token).toContain(token)
  })

  test("the aurora floor is only added with the Pro zone", () => {
    const inner = (h: string) => h.slice(h.indexOf('data-slot="hero-panel"')).match(/<div class="[^"]*"/g)![0]
    expect(inner(html)).toContain("pb-4xl")
    expect(inner(renderToStaticMarkup(<Hero lang="en" copy={homeCopy("en")} floor />))).toContain(
      "pb-[calc(var(--spacing-5xl)*2)]",
    )
  })

  test("Vietnamese hero", () => {
    const vi_ = renderToStaticMarkup(<Hero lang="vi" copy={homeCopy("vi")} />)
    expect(vi_).toContain('href="/vi/docs/installation"')
    expect(vi_).toContain("có designer")
    expect(vi_).toContain("Lưu thay đổi")
  })
})

describe("specimen contrast", () => {
  test("matches the WCAG 2 ratios", () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5)
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBe(1)
    expect(contrastRatio([255, 255, 255], [17, 17, 17])).toBeCloseTo(18.88, 2)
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
    expect(text()).toContain("--agent cursor")
    await act(async () => button("Claude Code").click())
    expect(text()).toContain("--agent claude")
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
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Cursor", "Claude Code", "Copilot", "Windsurf", "Gemini CLI", "Cline", "Other"])
    expect(marks).toEqual([
      ...["cursor", "claude", "copilot", "windsurf", "gemini", "cline"].map((name) => [name, "sm", "true"]),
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
