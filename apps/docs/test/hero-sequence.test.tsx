// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { HeroStage } from "@/components/home/hero-stage"
import { FALLBACK_MS, TIMING } from "@/components/home/hero-sequence"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type Recorded = { el: Element; keyframes: Keyframe[]; options: KeyframeAnimationOptions }

describe("hero sequence", () => {
  let container: HTMLDivElement
  let recorded: Recorded[]
  let reduced = false
  let scripting = true

  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    reduced = false
    scripting = true
    recorded = []
    window.matchMedia = ((query: string) => ({
      matches: query.includes("reduce") ? reduced : query.includes("scripting") ? scripting : false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    Element.prototype.animate = function (this: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      recorded.push({ el: this, keyframes, options })
      return { finished: Promise.resolve(), cancel() {}, pause() {}, play() {}, playState: "finished" } as unknown as Animation
    } as unknown as typeof Element.prototype.animate
    container = document.createElement("div")
    document.body.append(container)
  })
  afterEach(() => {
    delete (Element.prototype as { getAnimations?: unknown }).getAnimations
    vi.useRealTimers()
    container.remove()
  })

  // Each test loads a fresh module: the sequence plays once per page load.
  const mount = async () => {
    const { HeroStage: Stage } = await import("@/components/home/hero-stage")
    const root = createRoot(container)
    await act(async () => root.render(<Stage lang="en" copy={homeCopy("en")} />))
    return { root, stage: container.querySelector<HTMLElement>('[data-slot="hero-stage"]')! }
  }
  const run = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
    })
  }

  test("the table of timings is in one place and totals about five seconds", () => {
    const typing = homeCopy("en").chat.prompt.length * ((TIMING.char[0] + TIMING.char[1]) / 2)
    const total =
      TIMING.start + TIMING.caretWait + typing + TIMING.beforeSend + TIMING.press + TIMING.send +
      TIMING.agentIn + TIMING.dots + 9 * ((TIMING.word[0] + TIMING.word[1]) / 2) + TIMING.frameGap + TIMING.blocksAfter + 5 * TIMING.blockStep + 250
    expect(total).toBeGreaterThan(4500)
    expect(total).toBeLessThan(6000)
    expect(HeroStage).toBeTypeOf("function")
  })

  test("plays in order from the pending state and ends in the normal one", async () => {
    const { root, stage } = await mount()
    expect(stage.dataset.heroSeq).toBe("pending")
    const chars = [...stage.querySelectorAll<HTMLElement>('[data-seq="char"]')]
    await run(TIMING.start + TIMING.caretWait + 1000)
    // Typing is under way: some characters are shown, in order, and not all of them.
    const shown = chars.filter((c) => c.style.opacity === "1").length
    expect(shown).toBeGreaterThan(5)
    expect(shown).toBeLessThan(chars.length)
    expect(chars.slice(0, shown).every((c) => c.style.opacity === "1")).toBe(true)
    expect(stage.querySelectorAll("[data-caret]")).toHaveLength(1)
    await run(6000)
    expect(stage.dataset.heroSeq).toBe("done")
    expect(stage.querySelector("[data-caret]")).toBeNull()
    // The composer's box shrinks to the message's by clip-path: nothing is ever scaled, so no text or corner is stretched.
    const morph = recorded.find((r) => r.el.getAttribute("data-seq") === "composer")!
    expect(morph.keyframes.every((f) => "clipPath" in f)).toBe(true)
    expect(String(morph.keyframes[1].clipPath)).toMatch(/^inset\(.*round /)
    for (const r of recorded) for (const frame of r.keyframes) for (const key of Object.keys(frame)) expect(["opacity", "transform", "translate", "clipPath", "offset"], key).toContain(key)
    expect(recorded.some((r) => r.keyframes.some((f) => /scale\(/.test(String(f.transform))))).toBe(true)
    for (const r of recorded.filter((r) => ["composer", "bubble", "composer-fill"].includes(r.el.getAttribute("data-seq") ?? ""))) {
      for (const f of r.keyframes) expect(String(f.transform ?? "")).not.toContain("scale")
    }
    await act(async () => root.unmount())
  })

  test("the pointer visits each block in visual order and leaves after the last detail", async () => {
    container.dataset.slot = "home-scene"
    const pointer = document.createElement("div")
    pointer.dataset.slot = "agent-pointer"
    container.prepend(pointer)
    const host = document.createElement("div")
    container.append(host)
    const { HeroStage: Stage } = await import("@/components/home/hero-stage")
    const demo = createRoot(host)
    await act(async () => demo.render(<Stage lang="vi" copy={homeCopy("vi")} />))
    const slots = host.querySelectorAll<HTMLElement>('[data-slot="hero-frame-slot"]')
    for (const slot of slots) {
      const y = ["stats", "pipeline", "types", "contacts", "owners", "followups"].indexOf(slot.dataset.block!) * 100
      slot.getBoundingClientRect = () => new DOMRect(0, y, 200, 100)
    }
    const row = host.querySelector<HTMLElement>('[data-block="pipeline"] li')!
    Object.defineProperty(row, "offsetWidth", { value: 100 })
    await run(8000)
    const blocks = recorded.filter((r) => r.el.getAttribute("data-seq") === "block")
    expect(blocks.map((r) => r.el.parentElement?.dataset.block)).toEqual(["stats", "pipeline", "types", "contacts", "owners", "followups"])
    const rowDelay = recorded.find((r) => r.el === row)!.options.delay!
    expect(rowDelay).toBeGreaterThan(blocks[1].options.delay!)
    expect(rowDelay).toBeLessThan(blocks[2].options.delay!)
    const movement = recorded.find((r) => r.el === pointer)!
    expect(movement.keyframes).toHaveLength(14)
    expect(movement.keyframes.at(-1)?.opacity).toBe(0)
    await act(async () => demo.unmount())
  })

  test("scrolling mid-sequence jumps to the end state", async () => {
    const { root, stage } = await mount()
    await run(TIMING.start + 1500)
    Object.defineProperty(window, "scrollY", { configurable: true, value: 120 })
    await act(async () => window.dispatchEvent(new Event("scroll")))
    expect(stage.dataset.heroSeq).toBe("done")
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 })
    await act(async () => root.unmount())
  })

  test("focusing something in the hero jumps to the end state", async () => {
    const section = document.createElement("section")
    container.append(section)
    const host = document.createElement("div")
    section.append(host)
    const { HeroStage: Stage } = await import("@/components/home/hero-stage")
    const root = createRoot(host)
    await act(async () => root.render(<Stage lang="en" copy={homeCopy("en")} />))
    await run(TIMING.start + 500)
    await act(async () => section.dispatchEvent(new FocusEvent("focusin", { bubbles: true })))
    expect(host.querySelector<HTMLElement>('[data-slot="hero-stage"]')!.dataset.heroSeq).toBe("done")
    await act(async () => root.unmount())
  })

  test("a script that starts after the 4s fallback went off shows the end state once: it never hides the hero and replays", async () => {
    // The CSS fallback animation has been running for this long when the script starts.
    const elapsed = (ms: number) => {
      Element.prototype.getAnimations = function () {
        return [{ animationName: "hero-seq-show", currentTime: ms } as unknown as Animation]
      }
    }
    elapsed(FALLBACK_MS + 300)
    let late = await mount()
    expect(late.stage.dataset.heroSeq).toBe("done")
    await run(9000)
    expect(late.stage.dataset.heroSeq).toBe("done")
    expect(recorded).toHaveLength(0)
    expect(late.stage.querySelector("[data-caret]")).toBeNull()
    await act(async () => late.root.unmount())
    container.replaceChildren()

    // Early enough to play, but the 500ms start lands past the fallback: it stops before `running`, never after.
    vi.resetModules()
    elapsed(FALLBACK_MS - TIMING.start - 400)
    late = await mount()
    expect(late.stage.dataset.heroSeq).toBe("pending")
    elapsed(FALLBACK_MS + 100)
    await run(TIMING.start + 50)
    expect(late.stage.dataset.heroSeq).toBe("done")
    expect(recorded).toHaveLength(0)
    await act(async () => late.root.unmount())
    container.replaceChildren()

    // Well before the fallback it plays as usual.
    vi.resetModules()
    elapsed(300)
    const early = await mount()
    await run(TIMING.start + 100)
    expect(early.stage.dataset.heroSeq).toBe("running")
    await act(async () => early.root.unmount())
  })

  test("the fallback time in the script is the one in the CSS", async () => {
    const { readFileSync } = await import("node:fs")
    const path = await import("node:path")
    const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8")
    expect(css).toContain(`hero-seq-show 0s linear ${FALLBACK_MS / 1000}s forwards`)
    expect(css).toContain(`hero-seq-reveal 0s linear ${FALLBACK_MS / 1000}s forwards`)
    expect(css).toContain(`hero-seq-hide 0s linear ${FALLBACK_MS / 1000}s forwards`)
  })

  test("reduced motion or no scripting: the end state at once, nothing typed or animated", async () => {
    for (const mode of ["reduced", "noscript"]) {
      reduced = mode === "reduced"
      scripting = mode !== "noscript"
      recorded = []
      vi.resetModules()
      const { root, stage } = await mount()
      expect(stage.dataset.heroSeq, mode).toBe("done")
      await run(8000)
      expect(recorded, mode).toHaveLength(0)
      await act(async () => root.unmount())
      container.replaceChildren()
    }
  })

  test("the server markup is the end state and the start state is drawn only with scripting and motion allowed", async () => {
    const { readFileSync } = await import("node:fs")
    const path = await import("node:path")
    const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8")
    expect(css).toMatch(/@media \(scripting: enabled\) and \(prefers-reduced-motion: no-preference\) \{\s*\[data-hero-seq\]/)
    // Without them the composer is hidden and everything else is shown.
    expect(css.indexOf('[data-seq="composer"] {\n  visibility: hidden')).toBeGreaterThan(-1)
    expect(css.indexOf('[data-seq="composer"] {\n  visibility: hidden')).toBeLessThan(css.indexOf("@media (scripting: enabled)"))
    // The composer shows from the first paint; if the script has not started after 4s the end state shows by itself.
    expect(css).toMatch(/\[data-seq="composer"\] \{\s*visibility: visible;\s*\}/)
    expect(css).toMatch(/\[data-hero-seq="pending"\] \[data-seq="composer"\] \{\s*animation: hero-seq-hide 0s linear 4s forwards/)
    expect(css).toContain("@keyframes hero-seq-show")
  })
})
