// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { AgentLoop } from "@/components/home/agent-loop"
import { homeCopy } from "@/lib/docs/home"
import { SPECS } from "@/lib/specs"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const button = {
  variants: SPECS.button.props.variant!.values!,
  sizes: SPECS.button.props.size!.values!,
}

describe("agent loop turns by itself", () => {
  let container: HTMLDivElement
  let intersect: (visible: boolean) => void
  let reduced = false

  beforeEach(() => {
    reduced = false
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          intersect = (visible) => callback([{ isIntersecting: visible }])
        }
        observe() {}
        disconnect() {}
      },
    )
    window.matchMedia = ((query: string) => ({
      matches: reduced && query.includes("reduce"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    container = document.createElement("div")
    document.body.append(container)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    container.remove()
  })

  const c = homeCopy("en")
  const mount = async () => {
    const root = createRoot(container)
    await act(async () => root.render(<AgentLoop copy={c.loop} inside={c.inside} button={button} count={77} />))
    return root
  }
  const steps = () => [...container.querySelectorAll<HTMLButtonElement>("ol button")]
  const current = () => steps().findIndex((step) => step.getAttribute("aria-current") === "step")
  const bar = () => container.querySelector('[data-slot="loop-progress"]')
  const finish = async () =>
    act(async () => {
      bar()!.dispatchEvent(new Event("animationend", { bubbles: true }))
    })

  test("a bar fills under the current step while it is on screen, and when it ends the next step takes over", async () => {
    const root = await mount()
    await act(async () => intersect(true))
    expect(current()).toBe(0)
    expect(bar()).not.toBeNull()
    expect(bar()!.parentElement!.parentElement).toBe(steps()[0])
    await finish()
    expect(current()).toBe(1)
    await finish()
    await finish()
    expect(current()).toBe(3)
    await finish()
    expect(current()).toBe(0)
    await act(async () => root.unmount())
  })

  test("the session panel follows the step", async () => {
    const root = await mount()
    await act(async () => intersect(true))
    const panel = () => container.querySelector('[data-slot="loop-panel"]')!.textContent
    expect(panel()).toContain("AGENTS.md")
    await finish()
    expect(panel()).toContain("list_components()")
    await act(async () => root.unmount())
  })

  test("the bar waits off screen and while the pointer is on the loop, and runs otherwise", async () => {
    const root = await mount()
    const state = () => (bar() as HTMLElement).style.animationPlayState
    expect(state()).toBe("paused")
    await act(async () => intersect(true))
    expect(state()).toBe("running")
    const section = container.querySelector("section")!
    await act(async () => {
      section.dispatchEvent(new MouseEvent("pointerover", { bubbles: true, relatedTarget: document.body }))
    })
    expect(state()).toBe("paused")
    await act(async () => {
      section.dispatchEvent(new MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body }))
    })
    expect(state()).toBe("running")
    await act(async () => intersect(false))
    expect(state()).toBe("paused")
    await act(async () => root.unmount())
  })

  test("picking a step shows it and stops the turning for good", async () => {
    const root = await mount()
    await act(async () => intersect(true))
    await act(async () => steps()[2].click())
    expect(current()).toBe(2)
    expect(bar()).toBeNull()
    await act(async () => root.unmount())
  })

  test("under reduced motion nothing turns", async () => {
    reduced = true
    const root = await mount()
    await act(async () => intersect(true))
    expect(bar()).toBeNull()
    expect(current()).toBe(0)
    await act(async () => root.unmount())
  })

  test("a rail under the current step shows the time: a 3px gray track with the fill on it", async () => {
    const root = await mount()
    const track = bar()!.parentElement!
    expect(track.className).toContain("h-[3px]")
    expect(track.className).toContain("bg-background-gray")
    expect(track.className).toContain("rounded-full")
    expect(track.hasAttribute("aria-hidden")).toBe(true)
    expect(bar()!.className).toContain("bg-background-inverse")
    await act(async () => root.unmount())
  })

  test("the session panel hugs its content on a phone and keeps its height from lg", async () => {
    const root = await mount()
    const body = container.querySelector('[data-slot="loop-panel"] [data-step]')!
    expect(body.className).toContain("lg:min-h-132")
    expect(body.className.split(" ")).not.toContain("min-h-132")
    await act(async () => root.unmount())
  })

  test("the section no longer pins: no track, no sticky stage", async () => {
    const root = await mount()
    expect(container.querySelector('[data-slot="loop-track"]')).toBeNull()
    expect(container.innerHTML).not.toContain("pin:sticky")
    await act(async () => root.unmount())
  })
})
