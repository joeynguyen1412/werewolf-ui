import { PIN_QUERY } from "./pin"

/**
 * The hero's scripted sequence (Joey, 2026-11-15): an empty composer, the prompt typed into it, Enter, the composer
 * becoming the user's message, the agent's dots and reply, then the app frame and its six blocks. Every time is here,
 * in ms; `tokens` are motion tokens read from the page's CSS, so the sequence follows the theme's motion.
 *
 * Transform and opacity are all that change in the page's flow: every element's final box is laid out from the first
 * paint and hidden by CSS (`[data-hero-seq="pending"]` in globals.css). The one exception is the agent's live bubble,
 * which is absolute, contained (`contain: layout paint`) and sized from its words. Text streams by revealing spans, so
 * React never re-renders the hero for a character. The server HTML is the end state; the script plays once.
 */
export const TIMING = {
  /** After load, for the headline's own reveal to finish. */
  start: 500,
  composerIn: 200,
  /** The caret blinks in the empty composer before the first character. */
  caretWait: 350,
  /** Per character, picked at random in this range. */
  char: [25, 45],
  /** Extra pause after a comma. */
  comma: 160,
  /** From the last character to the press on the send button. */
  beforeSend: 300,
  press: 140,
  /** The composer becomes the message (FLIP). */
  send: 300,
  agentIn: 200,
  /** The agent's dots, before its first word. */
  dots: 650,
  /** Per reply word, picked at random in this range. */
  word: [40, 60],
  frameGap: 100,
  /** The rail and the top bar follow the frame; the blocks follow the rail. */
  railAfter: 150,
  blocksAfter: 300,
  blockStep: 70,
  /** Motion tokens: how long each part takes. */
  tokens: { frame: "slow", rail: "medium", block: "medium", message: "medium" },
} as const

const SKIP = Symbol("hero-sequence-skip")
const REDUCED = "(prefers-reduced-motion: reduce)"

let played = false

type Step = { pause: () => void; resume: () => void; cancel: () => void }

/**
 * Plays the sequence inside `root` (the hero stage) and returns a cleanup. It ends in the page's normal state
 * (`data-hero-seq="done"`) on its own, when the reader scrolls or focuses something in the hero, or when it can't run
 * (reduced motion, no scripting, no Web Animations).
 */
export function startHeroSequence(root: HTMLElement): () => void {
  const win = root.ownerDocument.defaultView
  const supported =
    win &&
    typeof root.animate === "function" &&
    typeof win.matchMedia === "function" &&
    !win.matchMedia(REDUCED).matches &&
    win.matchMedia("(scripting: enabled)").matches
  if (played || !supported || win.scrollY > 8) {
    root.dataset.heroSeq = "done"
    played = true
    return () => {}
  }

  const doc = root.ownerDocument
  const style = win.getComputedStyle(root)
  const token = (name: string, fallback: number) => parseFloat(style.getPropertyValue(name)) || fallback
  const duration = { fast: token("--duration-fast", 160), medium: token("--duration-medium", 250), slow: token("--duration-slow", 400) }
  const easing = style.getPropertyValue("--ease-enter").trim() || "cubic-bezier(0.05, 0.7, 0.1, 1)"
  const tokenMs = (key: keyof typeof TIMING.tokens) => duration[TIMING.tokens[key]]

  const one = (name: string) => root.querySelector<HTMLElement>(`[data-seq="${name}"]`)
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-seq="${name}"]`)]
  const chars = all("char")
  const words = all("word")
  const copies = all("block")
  const pinned = win.matchMedia(PIN_QUERY).matches
  // Pinned, the scene draws the blocks itself over the frame's slots; they come in on the same clock.
  const sceneBlocks = pinned ? [...doc.querySelectorAll<HTMLElement>('[data-slot="scene-block-in"]')] : []
  const composer = one("composer")
  const lead = one("lead")
  const placeholder = one("placeholder")
  const send = one("send")
  const bubble = one("bubble")
  if (!composer || !lead || !bubble || !chars.length) {
    root.dataset.heroSeq = "done"
    return () => {}
  }

  const live = one("reply-live")
  const liveText = one("reply-text")
  const slot = one("reply-slot")
  // The slot is the widest the bubble may get: at that width the words wrap, as in the final reply.
  const fit = () => {
    if (!live || !liveText || !slot) return
    liveText.style.maxWidth = `${Math.max(0, slot.clientWidth - 2)}px`
    live.style.width = `${liveText.offsetWidth + 2}px`
    live.style.height = `${liveText.offsetHeight + 2}px`
  }

  const animations: Animation[] = []
  const steps = new Set<Step>()
  let ended = false
  let hidden = doc.visibilityState === "hidden"

  const play = (el: Element | null | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    if (!el) return null
    const animation = el.animate(keyframes, { easing, fill: "both", ...options })
    animations.push(animation)
    if (hidden) animation.pause()
    return animation
  }

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      let remaining = ms
      let startedAt = 0
      let timer = 0
      const step: Step = {
        pause() {
          win.clearTimeout(timer)
          remaining -= performance.now() - startedAt
        },
        resume() {
          startedAt = performance.now()
          timer = win.setTimeout(done, Math.max(0, remaining))
        },
        cancel() {
          win.clearTimeout(timer)
          reject(SKIP)
        },
      }
      const done = () => {
        steps.delete(step)
        resolve()
      }
      steps.add(step)
      if (!hidden) step.resume()
    })
  const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min)

  const end = () => {
    if (ended) return
    ended = true
    played = true
    for (const step of steps) step.cancel()
    steps.clear()
    for (const animation of animations) animation.cancel()
    for (const el of [...chars, ...sceneBlocks, placeholder]) el?.style.removeProperty("opacity")
    for (const el of [...words, live, liveText]) el?.removeAttribute("style")
    composer.querySelectorAll("[data-caret]").forEach((el) => el.removeAttribute("data-caret"))
    send?.removeAttribute("data-pressed")
    bubble.style.removeProperty("transform-origin")
    root.dataset.heroSeq = "done"
    win.removeEventListener("scroll", onScroll)
    doc.removeEventListener("visibilitychange", onVisibility)
    root.closest("section")?.removeEventListener("focusin", end)
  }

  const onScroll = () => {
    if (win.scrollY > 8) end()
  }
  const onVisibility = () => {
    hidden = doc.visibilityState === "hidden"
    for (const step of steps) hidden ? step.pause() : step.resume()
    for (const animation of animations) {
      if (hidden && animation.playState === "running") animation.pause()
      else if (!hidden && animation.playState === "paused") animation.play()
    }
  }
  win.addEventListener("scroll", onScroll, { passive: true })
  doc.addEventListener("visibilitychange", onVisibility)
  root.closest("section")?.addEventListener("focusin", end)

  fit()
  // Pinned scene blocks have no pending style of their own: hold them hidden until their turn.
  for (const el of sceneBlocks) el.style.opacity = "0"

  const rise = (el: Element | null | undefined, ms: number, delay = 0) =>
    play(el, [{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: ms, delay })

  const caretTo = (el: HTMLElement) => {
    composer.querySelectorAll("[data-caret]").forEach((node) => node.removeAttribute("data-caret"))
    el.setAttribute("data-caret", "")
  }

  const run = async () => {
    await wait(TIMING.start)
    root.dataset.heroSeq = "running"
    // 1. The empty composer, its caret blinking.
    rise(composer, TIMING.composerIn)
    lead.setAttribute("data-caret", "")
    lead.setAttribute("data-blink", "")
    await wait(TIMING.composerIn + TIMING.caretWait)

    // 2. The prompt types in.
    lead.removeAttribute("data-blink")
    if (placeholder) placeholder.style.opacity = "0"
    for (const char of chars) {
      await wait(between(TIMING.char) + (char.textContent === "," ? TIMING.comma : 0))
      char.style.opacity = "1"
      caretTo(char)
    }

    // 3. Enter: a beat, then the send button is pressed.
    await wait(TIMING.beforeSend)
    send?.setAttribute("data-pressed", "")
    await wait(TIMING.press)
    composer.querySelectorAll("[data-caret]").forEach((node) => node.removeAttribute("data-caret"))

    // 4. The message is sent: the user's bubble takes the composer's place and settles into its own (FLIP).
    const from = composer.getBoundingClientRect()
    const to = bubble.getBoundingClientRect()
    bubble.style.transformOrigin = "0 0"
    const flip = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / (to.width || 1)}, ${from.height / (to.height || 1)})`
    play(bubble, [{ transform: flip, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], { duration: TIMING.send })
    play(composer, [{ opacity: 1 }, { opacity: 0 }], { duration: TIMING.send * 0.6 })
    rise(one("you-avatar"), TIMING.send)
    await wait(TIMING.send)
    send?.removeAttribute("data-pressed")

    // 5. The agent: its avatar and a small bubble with the dots, then the reply word by word. The bubble hugs what it
    // holds: it is sized from its text, and `reply-live` eases that size (its only layout change, contained).
    const message = tokenMs("message")
    rise(one("agent-avatar"), message)
    rise(live, message)
    fit()
    const typing = one("typing")
    play(typing, [{ opacity: 0 }, { opacity: 1 }], { duration: TIMING.agentIn })
    await wait(TIMING.agentIn + TIMING.dots)
    play(typing, [{ opacity: 1 }, { opacity: 0 }], { duration: duration.fast })
    for (const word of words) {
      await wait(between(TIMING.word))
      word.style.display = "inline"
      play(word, [{ opacity: 0 }, { opacity: 1 }], { duration: duration.fast })
      fit()
    }
    await wait(duration.fast)

    // 6. The screen: the frame, then its rail and bar, then the six blocks one after another (the row on phones).
    await wait(TIMING.frameGap)
    const frame = tokenMs("frame")
    play(one("frame-chrome"), [{ opacity: 0, transform: "translateY(8px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: frame })
    for (const part of ["rail", "bar"]) play(one(part), [{ opacity: 0 }, { opacity: 1 }], { duration: tokenMs("rail"), delay: TIMING.railAfter })
    const cards = one("cards")
    const finals: (Animation | null)[] = []
    if (cards) finals.push(rise(cards, tokenMs("block"), TIMING.blocksAfter))
    ;[copies, sceneBlocks].forEach((list) =>
      list.forEach((el, index) =>
        finals.push(rise(el, tokenMs("block"), TIMING.blocksAfter + index * TIMING.blockStep)),
      ),
    )
    await Promise.all([...finals, ...animations].map((animation) => animation?.finished))
    end()
  }

  void run().catch((reason) => {
    if (reason !== SKIP) end()
  })

  return () => {
    if (ended) return
    // Unmounted mid-sequence (a remount replays it): back to the start state.
    ended = true
    root.dataset.heroSeq = "pending"
    for (const step of steps) step.cancel()
    steps.clear()
    for (const animation of animations) animation.cancel()
    for (const el of sceneBlocks) el.style.removeProperty("opacity")
    win.removeEventListener("scroll", onScroll)
    doc.removeEventListener("visibilitychange", onVisibility)
    root.closest("section")?.removeEventListener("focusin", end)
  }
}
