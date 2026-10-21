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
    expect(html).toMatch(
      /<h1[^>]*>Ship apps that look <span data-shimmer="">designed<\/span> from the first prompt\.<\/h1>/,
    )
    expect(html).toContain("Your AI writes the code. Werewolf makes it look right.")
    expect(html).toMatch(
      /<a[^>]*href="\/docs\/installation"[^>]*data-glow=""[^>]*>Get Started<\/a>|<a[^>]*data-glow=""[^>]*href="\/docs\/installation"[^>]*>Get Started<\/a>/,
    )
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
