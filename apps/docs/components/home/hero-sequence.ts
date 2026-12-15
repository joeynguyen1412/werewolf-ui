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
  start: 400,
  /** The caret blinks in the composer, which is there from the first paint, before the first character. */
  caretWait: 200,
  /** Per character, picked at random in this range. */
  char: [25, 34],
  /** Extra pause after a comma. */
  comma: 160,
  /** From the last character to the press on the send button. */
  beforeSend: 130,
  press: 110,
  /** The composer's box shrinks to the message's (clip-path), its fill turns accent and the text changes places by fading. */
  send: 200,
  agentIn: 130,
  /** The agent's dots, before its first word. */
  dots: 240,
  /** Per reply word, picked at random in this range. */
  word: [28, 42],
  frameGap: 60,
  /** The rail and the top bar follow the frame; the blocks follow the rail. */
  railAfter: 150,
  blocksAfter: 300,
  blockStep: 460,
  /** Motion tokens: how long each part takes. */
  tokens: { frame: "slow", rail: "medium", block: "medium", message: "medium" },
} as const

/**
 * When the end state shows by itself if the script has not started (`hero-seq-show` in globals.css, which carries the
 * same time). A script that starts around or after it must not play: it would hide the finished hero and replay it.
 */
export const FALLBACK_MS = 4000
const FALLBACK_MARGIN = 200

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
  // How long the CSS fallback has been running for this hero (its animation, so a hero inserted by a later navigation
  // counts from its own start), or 0 when there is none.
  const fallbackElapsed = () => {
    const animation = root.querySelector("[data-seq=bubble]")?.getAnimations?.().find((a) => (a as CSSAnimation).animationName === "hero-seq-show")
    return Number(animation?.currentTime ?? 0)
  }
  const late = (ahead = 0) => fallbackElapsed() + ahead >= FALLBACK_MS - FALLBACK_MARGIN
  if (played || !supported || win.scrollY > 8 || late(TIMING.start)) {
    root.dataset.heroSeq = "done"
    played = true
    return () => {}
  }

  const doc = root.ownerDocument
  const style = win.getComputedStyle(root)
  const token = (name: string, fallback: number) => parseFloat(style.getPropertyValue(name)) || fallback
  const duration = { fast: token("--duration-fast", 160), medium: token("--duration-medium", 250), slow: token("--duration-slow", 400) }
  const easing = style.getPropertyValue("--ease-enter").trim() || "cubic-bezier(0.05, 0.7, 0.1, 1)"
  const standard = style.getPropertyValue("--ease-standard").trim() || "cubic-bezier(0.2, 0, 0, 1)"
  const tokenMs = (key: keyof typeof TIMING.tokens) => duration[TIMING.tokens[key]]

  const one = (name: string) => root.querySelector<HTMLElement>(`[data-seq="${name}"]`)
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-seq="${name}"]`)]
  const chars = all("char")
  const words = all("word")
  const copies = all("block")
  const scene = root.closest('[data-slot="home-scene"]')
  const pointer = scene?.querySelector<HTMLElement>('[data-slot="agent-pointer"]')
  const pinned = win.matchMedia(PIN_QUERY).matches
  // Pinned, the scene draws the blocks itself over the frame's slots; they come in on the same clock.
  const sceneBlocks = pinned && scene ? [...scene.querySelectorAll<HTMLElement>('[data-slot="scene-block-in"]')] : []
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
    liveText.style.maxWidth = `${Math.max(0, slot.getBoundingClientRect().width - 2)}px`
    const box = liveText.getBoundingClientRect()
    live.style.width = `${box.width + 2}px`
    live.style.height = `${box.height + 2}px`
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
    for (const el of [...chars, placeholder]) el?.style.removeProperty("opacity")
    for (const el of [...words, live, liveText]) el?.removeAttribute("style")
    composer.querySelectorAll("[data-caret]").forEach((el) => el.removeAttribute("data-caret"))
    send?.removeAttribute("data-pressed")
    root.dataset.heroSeq = "done"
    win.removeEventListener("resize", end)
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
      else if (!hidden && animation.playState === "paused" && !held.has(animation)) animation.play()
    }
  }
  win.addEventListener("scroll", onScroll, { passive: true })
  doc.addEventListener("visibilitychange", onVisibility)
  root.closest("section")?.addEventListener("focusin", end)

  fit()

  const riseFrames: Keyframe[] = [{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }]
  const rise = (el: Element | null | undefined, ms: number, delay = 0) => play(el, riseFrames, { duration: ms, delay })
  // Pinned scene blocks have no pending style of their own: a paused animation holds each one hidden until its turn.
  // It is cancelled at the end with the rest, so the block's own style never changes and its CSS transition never restarts.
  const held = new Set<Animation>()
  const sceneHeld = sceneBlocks.map((el) => {
    const animation = el.animate(riseFrames, { easing, fill: "both", duration: tokenMs("block") })
    animation.pause()
    animations.push(animation)
    held.add(animation)
    return animation
  })

  const caretTo = (el: HTMLElement) => {
    composer.querySelectorAll("[data-caret]").forEach((node) => node.removeAttribute("data-caret"))
    el.setAttribute("data-caret", "")
  }

  const run = async () => {
    await wait(TIMING.start)
    if (late()) return end()
    root.dataset.heroSeq = "running"
    // 1. The composer, already on screen with its placeholder, shows its caret blinking.
    lead.setAttribute("data-caret", "")
    lead.setAttribute("data-blink", "")
    await wait(TIMING.caretWait)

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

    // 4. The message is sent. The composer's box shrinks to the message's box (clip-path, so no text or corner is ever
    // scaled) while its fill turns accent and its text fades; the message's own text fades in at its final place.
    const from = composer.getBoundingClientRect()
    const to = bubble.getBoundingClientRect()
    const radius = (el: HTMLElement) => {
      const css = win.getComputedStyle(el)
      return [css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius].join(" ")
    }
    const shrunk = `inset(${to.top - from.top}px ${from.right - to.right}px ${from.bottom - to.bottom}px ${to.left - from.left}px round ${radius(bubble)})`
    // The start leaves room for the box's shadow, which a bare inset(0) would cut.
    play(composer, [{ clipPath: `inset(-16px round ${radius(composer)})`, opacity: 1 }, { clipPath: shrunk, opacity: 1, offset: 0.85 }, { clipPath: shrunk, opacity: 0 }], { duration: TIMING.send, easing: standard })
    play(one("composer-fill"), [{ opacity: 0 }, { opacity: 1 }], { duration: TIMING.send * 0.6, easing: standard })
    for (const part of all("composer-body")) play(part, [{ opacity: 1 }, { opacity: 0 }], { duration: TIMING.send * 0.4, easing: standard })
    play(bubble, [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: TIMING.send, easing: standard })
    play(one("you-avatar"), riseFrames, { duration: TIMING.send, easing: standard })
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
    win.addEventListener("resize", end)
    const phone = cards && cards.clientWidth > 0
    const targets = phone ? Array.from(cards.children) : copies
    // The setup grid has a different reading order. Follow the actual positions in the hero.
    const order = targets.map((el, index) => ({
      el, index, box: (phone ? el : el.parentElement!).getBoundingClientRect(),
    }))
    if (!phone) order.sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left)
    const origin = pointer?.getBoundingClientRect()
    const path: Keyframe[] = []
    const step = TIMING.blockStep
    const travel = Math.min(duration.fast, step / 2)
    const count = phone ? 1 : order.length
    const total = TIMING.blocksAfter + count * step + travel
    const point = (x: number, y: number, time: number, opacity = 1) => {
      if (!origin) return
      const transform = `translate(${x - origin.left}px, ${y - origin.top}px)`
      path.push({ transform, opacity, offset: time / total, easing: standard })
    }

    if (phone) rise(cards, tokenMs("block"), TIMING.blocksAfter)
    order.forEach(({ el, index, box: bounds }, position) => {
      const delay = TIMING.blocksAfter + Math.min(position, count) * step
      const heldBlock = sceneHeld[index]
      if (heldBlock) {
        heldBlock.effect?.updateTiming({ delay })
        held.delete(heldBlock)
        heldBlock.play()
      } else {
        rise(el, tokenMs("block"), delay)
      }
      // Only the first card is fully visible in the swipe row.
      if (position >= count) return
      const block = sceneBlocks[index] ?? el
      const details = block.querySelectorAll<HTMLElement>(
        '[data-slot="dashboard-block"]:not([data-block="stats"]) > :first-child, [data-slot="data-trend"] > *, li, tr, [data-build-bar]',
      )
      const visible = Array.from(details).filter((part) => part.offsetWidth && part.getBoundingClientRect().top < bounds.bottom)
      visible.forEach((part, i) => {
        const at = delay + (i + 1) * (step - travel) / (visible.length + 1)
        if (part.hasAttribute("data-build-bar")) {
          play(part, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: travel, delay: at })
        } else {
          rise(part, travel, at)
        }
      })

      const x = bounds.left + bounds.width * 0.23
      const y = bounds.top + bounds.height * 0.18
      const right = bounds.left + bounds.width * 0.72
      const bottom = bounds.top + bounds.height * 0.68
      if (!position) point(x - 32, y - 48, 0, 0)
      point(x, y, delay)
      point(right, bottom, delay + step - travel)
      if (position === count - 1) point(right + 12, bottom + 8, total, 0)
    })
    if (path.length) play(pointer, path, { duration: total, easing: "linear" })
    await Promise.all(animations.map((animation) => animation.finished))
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
    win.removeEventListener("resize", end)
    win.removeEventListener("scroll", onScroll)
    doc.removeEventListener("visibilitychange", onVisibility)
    root.closest("section")?.removeEventListener("focusin", end)
  }
}
