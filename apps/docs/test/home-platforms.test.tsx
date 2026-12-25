// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PLATFORMS_STEP, PLATFORM_VARIANTS, Platforms, platformCode } from "@/components/home/platforms"
import { homeCopy } from "@/lib/docs/home"
import { SPECS } from "@/lib/specs"
import { hasAngular, hasSvelte, hasVue } from "@/lib/framework-support"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const variants = SPECS.button.props.variant!.values!
const installs = {
  web: "npx werewolf-ui add button",
  ios: "npx werewolf-ui add button --platform ios",
  android: "npx werewolf-ui add button --platform android",
}
const element = (lang: "en" | "vi" = "en") => (
  <Platforms
    copy={homeCopy(lang).platforms}
    counts={{ components: Object.keys(SPECS).length, vue: Object.values(SPECS).filter(hasVue).length, svelte: Object.values(SPECS).filter(hasSvelte).length, angular: Object.values(SPECS).filter(hasAngular).length, native: Object.values(SPECS).filter((spec) => spec.native).length }}
    variants={variants}
    installs={installs}
  />
)

describe("platforms markup", () => {
  const html = renderToStaticMarkup(element())

  test("the spec box names the file and the Button's variants, the first one pressed", () => {
    expect(html).toMatch(/<h2 id="platforms"/)
    expect(html).toContain('data-slot="platform-spec"')
    expect(html).toContain("components/button.spec.json")
    const group = html.slice(html.indexOf('role="radiogroup"'))
    expect(group).toContain("flex-nowrap")
    expect(group).toContain("max-sm:col-span-2")
    for (const value of PLATFORM_VARIANTS) expect(group).toContain(`>${value}</button>`)
    expect(html.match(/data-state="on"/g)).toHaveLength(1)
    expect(html).toContain("ios: stable")
    expect(html).toContain("android: stable")
  })

  test("three outputs, each with its platform, file, a real Button, the code and the install line", () => {
    expect(html.match(/data-slot="platform-output"/g)).toHaveLength(3)
    for (const text of [
      "React",
      "SwiftUI",
      "Jetpack Compose",
      "button.tsx",
      "WerewolfButton.swift",
      "WerewolfButton.kt",
    ])
      expect(html, text).toContain(text)
    expect(html.match(/data-slot="platform-code"/g)).toHaveLength(3)
    for (const command of Object.values(installs)) expect(html, command).toContain(command)
    expect(html).toContain("&lt;Button&gt;Save&lt;/Button&gt;")
    expect(html).toContain("WerewolfButton(action: { save() }) { Text(&quot;Save&quot;) }")
    expect(html).toContain("WerewolfButton(onClick = { save() }) { Text(&quot;Save&quot;) }")
    expect(html.match(/data-slot="button"/g)!.length).toBeGreaterThanOrEqual(3)
  })

  test("three separate 1.5px rounded lines with an arrowhead each, drawn from the first render, hidden below 1040px", () => {
    const svg = html.match(/<svg[\s\S]*?<\/svg>/)![0]
    expect(svg.match(/stroke-width="1.5"/g)).toHaveLength(6)
    expect(svg.match(/stroke-linecap="round"/g)).toHaveLength(6)
    expect(svg.match(/stroke="var\(--color-border-control\)"/g)).toHaveLength(6)
    expect(svg.match(/<circle/g)).toHaveLength(3)
    expect(svg).toContain("motion-safe:block")
    const wrap = html.slice(html.lastIndexOf("<div", html.indexOf("<svg")), html.indexOf("<svg"))
    expect(wrap).toContain('aria-hidden="true"')
    expect(wrap).toContain("min-[1040px]:block")
    expect(wrap).toContain("hidden")
  })

  test("the Vietnamese page keeps the spec's own keys and translates the words around them", () => {
    const vi = renderToStaticMarkup(element("vi"))
    expect(vi).toContain("Một spec. Web, iOS và Android.")
    expect(vi).toContain(">Nguồn<")
    expect(vi).toContain("ios: stable")
  })
})

describe("platform code", () => {
  test("solid names no variant; the others name it in each language's own style", () => {
    expect(platformCode("web", "solid")).toBe("<Button>Save</Button>")
    expect(platformCode("web", "soft")).toBe('<Button variant="soft">Save</Button>')
    expect(platformCode("ios", "secondary")).toBe(
      'WerewolfButton(variant: .secondary, action: { save() }) { Text("Save") }',
    )
    expect(platformCode("android", "destructive")).toBe(
      'WerewolfButton(variant = WerewolfButtonVariant.Destructive, onClick = { save() }) { Text("Save") }',
    )
  })

  test("every variant it turns through is in the Button spec", () => {
    for (const value of PLATFORM_VARIANTS) expect(variants).toContain(value)
  })
})

describe("platforms turn by themselves", () => {
  let container: HTMLDivElement
  let intersect: (visible: boolean) => void

  beforeEach(() => {
    vi.useFakeTimers()
    class FakeObserver {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = (visible) => callback([{ isIntersecting: visible }])
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", FakeObserver)
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    )
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    container = document.createElement("div")
    document.body.append(container)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    container.remove()
  })

  const current = () => container.querySelector('[data-state="on"]')!.textContent
  const shownCode = () => container.querySelector('[data-platform="web"] [data-slot="platform-code"]')!.textContent

  test("the variant moves on every few seconds while the section is on screen, and the code follows", async () => {
    const root = createRoot(container)
    await act(async () => root.render(element()))
    expect(current()).toBe("solid")
    await act(async () => vi.advanceTimersByTime(PLATFORMS_STEP * 3))
    expect(current()).toBe("solid")
    await act(async () => intersect(true))
    await act(async () => vi.advanceTimersByTime(PLATFORMS_STEP))
    expect(current()).toBe("secondary")
    expect(shownCode()).toBe('<Button variant="secondary">Save</Button>')
    await act(async () => vi.advanceTimersByTime(PLATFORMS_STEP * 3))
    expect(current()).toBe("solid")
    await act(async () => intersect(false))
    await act(async () => vi.advanceTimersByTime(PLATFORMS_STEP * 3))
    expect(current()).toBe("solid")
    await act(async () => root.unmount())
  })

  test("picking a variant shows it in every output and stops the turning for good", async () => {
    const root = createRoot(container)
    await act(async () => root.render(element()))
    await act(async () => intersect(true))
    const items = [...container.querySelectorAll<HTMLButtonElement>('[role="radiogroup"] button')]
    await act(async () => items[2].click())
    expect(current()).toBe("soft")
    expect(shownCode()).toBe('<Button variant="soft">Save</Button>')
    expect(container.querySelector('[data-platform="android"] [data-slot="platform-code"]')!.textContent).toContain(
      "WerewolfButtonVariant.Soft",
    )
    await act(async () => vi.advanceTimersByTime(PLATFORMS_STEP * 5))
    expect(current()).toBe("soft")
    await act(async () => root.unmount())
  })
})
