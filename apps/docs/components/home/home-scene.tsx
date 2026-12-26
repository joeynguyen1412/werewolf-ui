"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowsHorizontal, IconPointer } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { ALL_LIT, ComparePair, ComparePins, CompareNotes, litNotes, placePins, type PinXs } from "./compare-pair"
import { CopyPrompt } from "./copy-prompt"
import { DashboardBeforeScreen } from "./dashboard/before"
import { DashboardBlock } from "./dashboard/blocks"
import { DASHBOARD_BLOCKS } from "./dashboard/data"
import { DashboardScreen } from "./dashboard/screen"
import { DASHBOARD_GRID, DashboardShell, gridArea } from "./dashboard/shell"
import { Hero } from "./hero"
import { Reveal } from "./reveal"
import { revealItem } from "./reveal-item"
import { TitleText } from "./title-text"
import { usePinned } from "./pin"
import { SMOOTH_SCROLL_EVENT } from "./smooth-scroll"

/*
 * The first three screens of the homepage as one pinned scene (Joey, 2026-10-30). Six CRM blocks start in the
 * app frame of the hero (Joey, 2026-11-15), fly down into a bento beside the setup prompt, grow into one whole dashboard, and that
 * dashboard shrinks into the "Same prompt. Different result." comparison, where the default AI version slides in from
 * the left. Scroll drives every step, so scrolling back plays it in reverse.
 *
 * Where it can't pin (narrow or short screens, reduced motion) the same markup is plain sections: the hero, the setup
 * section with the blocks as a bento, and the comparison. The `pin:` variant (globals.css) styles the pinned version.
 */

/** The scene's length after the first screen, in screen heights. Each step below is placed on this scale. */
const LENGTH = 4.4
const STEPS = {
  /** The hero scrolls away and the blocks fly into the bento. */
  fly: [0, 1],
  /** The setup prompt steps aside and the blocks grow into the dashboard. */
  merge: [1.45, 2.35],
  /** The dashboard shrinks into the comparison frame. */
  compare: [2.75, 3.4],
  /** The default AI screen slides in to the middle. */
  reveal: [3.4, 3.9],
} as const

/**
 * Where on the scale each focusable part stands still on screen, and where to scroll to show it. Tabbing into a part
 * that is off screen scrolls the scene there first, so focus never lands on something hidden or on its way out, and
 * the tab order matches the plain sections: the hero's actions, the setup prompt, then the comparison's slider.
 */
const FOCUS_STOPS = {
  hero: { still: [0, 0.2], at: 0 },
  setup: { still: [STEPS.fly[1], STEPS.merge[0]], at: (STEPS.fly[1] + STEPS.merge[0]) / 2 },
  compare: { still: [STEPS.reveal[1], LENGTH], at: (STEPS.reveal[1] + LENGTH) / 2 },
} as const

/** Blocks leave one after another, this far apart on the scale above, so they don't move as one sheet. */
const STAGGER = 0.045

// The bento's areas exist from md; below it the cells stack in order, so they carry no area there.
const BENTO_AREA: Record<(typeof DASHBOARD_BLOCKS)[number], string> = {
  stats: "md:[grid-area:stats]",
  pipeline: "md:[grid-area:pipeline]",
  contacts: "md:[grid-area:contacts]",
  types: "md:[grid-area:types]",
  owners: "md:[grid-area:owners]",
  followups: "md:[grid-area:followups]",
}
type Rect = { x: number; y: number; w: number; h: number }
type Pose = Rect & { r: number; k: number }

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const progress = (value: number, [start, end]: readonly [number, number]) => clamp((value - start) / (end - start))
/** Slow in, slow out: a block eases off and settles, the way a hand moves a card. */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  w: mix(a.w, b.w, t),
  h: mix(a.h, b.h, t),
  r: mix(a.r, b.r, t),
  k: mix(a.k, b.k, t),
})
const pose = (rect: Rect, r = 0, k = 1): Pose => ({ ...rect, r, k })
const moving = (t: number) => t > 0 && t < 1
const setWillChange = (el: HTMLElement | null, on: boolean) => {
  if (!el) return
  const next = on ? "transform" : "auto"
  if (el.style.willChange !== next) el.style.willChange = next
}


type Geometry = {
  /** The pinned stage: its height (one step on the scale), width and its top under the header. */
  height: number
  width: number
  top: number
  /** Where each block starts: its place in the hero's app frame. */
  start: Pose[]
  bento: Rect[]
  dash: Rect[]
  shell: Rect
  /** Where the dashboard lands in the comparison, and how much it shrinks to get there. */
  frame: Rect
  scale: number
}

function withCode(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith("`") ? (
      <code key={i} className="code-inline">
        {part.slice(1, -1)}
      </code>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  )
}

function SetupLead({ lang, lead, requirements }: { lang: Lang; lead: string; requirements: HomeCopy["requirements"] }) {
  return (
    <p data-slot="setup-requirements" className="text-md text-text-secondary">
      {lead} {withCode(requirements.summary)}{" "}
      <Link
        href={localePath(lang, "/docs/installation")}
        className="rounded-inner text-text-primary underline underline-offset-2 outline-hidden focus-visible:focus-ring"
      >
        {requirements.link}
      </Link>
    </p>
  )
}

export function HomeScene({ lang, copy }: { lang: Lang; copy: HomeCopy }) {
  const pinned = usePinned()
  const [ready, setReady] = React.useState(false)
  const [split, setSplit] = React.useState(50)
  const [dragging, setDragging] = React.useState(false)
  const [interactive, setInteractive] = React.useState(false)
  // The comparison's title is at opacity 0 until it arrives; until then screen readers skip it too.
  const [titleShown, setTitleShown] = React.useState(false)
  // Which note of each side has its pin on screen, as the handle uncovers the screens.
  const [lit, setLit] = React.useState(ALL_LIT)
  // The before snapshot waits until the user scrolls past the hero, so it is decoded well before the reveal.
  const [beforeReady, setBeforeReady] = React.useState(false)
  const beforeReadyRef = React.useRef(false)


  const root = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const hero = React.useRef<HTMLDivElement>(null)
  const setupText = React.useRef<HTMLDivElement>(null)
  const shell = React.useRef<HTMLDivElement>(null)
  const head = React.useRef<HTMLDivElement>(null)
  const before = React.useRef<HTMLDivElement>(null)
  const beforeMask = React.useRef<HTMLDivElement>(null)
  const beforeInner = React.useRef<HTMLDivElement>(null)
  const handle = React.useRef<HTMLDivElement>(null)
  const slider = React.useRef<HTMLDivElement>(null)
  const labels = React.useRef<HTMLDivElement>(null)
  const pins = React.useRef<HTMLDivElement>(null)
  const blocks = React.useRef<(HTMLDivElement | null)[]>([])
  const bentoSlots = React.useRef<(HTMLDivElement | null)[]>([])
  const dashSlots = React.useRef<(HTMLDivElement | null)[]>([])
  const geometry = React.useRef<Geometry | null>(null)
  const splitRef = React.useRef(50)
  const draggingRef = React.useRef(false)
  const dragStageLeft = React.useRef<number | null>(null)
  const interactiveRef = React.useRef(false)
  const titleShownRef = React.useRef(false)
  const litKey = React.useRef("")
  const pinsStale = React.useRef(true)
  const pinXs = React.useRef<PinXs | undefined>(undefined)
  // The size each block is laid out at, so a frame only resizes a block when it has to.
  const blockSizes = React.useRef<string[]>([])
  /** How far into the scene the page is scrolled, on the scale above. */
  const position = React.useCallback(() => {
    const g = geometry.current
    if (!g || !g.height || !root.current) return null
    return clamp((g.top - root.current.getBoundingClientRect().top) / g.height, 0, LENGTH)
  }, [])

  /**
   * Moves only the comparison reveal and handle using pure GPU `translate3d` counter-translation (no `clip-path`
   * repaint, no layout read, and no React re-render unless a pin crosses the handle).
   */
  const applySplit = React.useCallback(
    (shown: number, frame: Rect, active: boolean) => {
      const hideX = ((100 - shown) / 100) * frame.w
      if (beforeMask.current) beforeMask.current.style.transform = `translate3d(${-hideX}px, 0, 0)`
      if (beforeInner.current) beforeInner.current.style.transform = `translate3d(${hideX}px, 0, 0)`
      if (handle.current) handle.current.style.transform = `translate3d(${frame.x + (frame.w * shown) / 100}px, 0, 0)`
      setWillChange(beforeMask.current, active)
      setWillChange(beforeInner.current, active)
      setWillChange(handle.current, active)
      if (slider.current && interactiveRef.current) {
        const rounded = Math.round(shown)
        slider.current.setAttribute("aria-valuenow", String(rounded))
        slider.current.setAttribute("aria-valuetext", copy.intro.sliderValue.replace("{n}", String(rounded)))
      }
      const next = litNotes(shown, pinXs.current)
      const key = `${next.before.join()}|${next.after.join()}`
      if (key !== litKey.current) {
        litKey.current = key
        setLit(next)
      }
    },
    [copy.intro.sliderValue],
  )

  const render = React.useCallback(() => {
    const g = geometry.current
    const v = position()
    if (!g || v === null) return

    // 1. The hero leaves at scroll speed and the setup text arrives from below, as if the page scrolled on.
    const fly = progress(v, STEPS.fly)
    hero.current!.style.transform = `translate3d(0, ${-g.height * fly}px, 0)`
    const aside = ease(progress(v, [STEPS.merge[0], STEPS.merge[0] + 0.45]))
    setupText.current!.style.transform = `translate3d(${-48 * aside}px, ${g.height * (1 - fly)}px, 0)`
    setupText.current!.style.opacity = String(1 - aside)
    // Faded out, it lets clicks through to the comparison but stays in the tab order (not `visibility: hidden`), so
    // Shift+Tab from the slider still reaches the prompt and the agent toggle; focusing them brings this step back.
    setupText.current!.style.pointerEvents = aside === 1 ? "none" : ""

    // 2. The app frame fades in around the blocks while they grow into place.
    const frameIn = ease(progress(v, [STEPS.merge[0] + 0.15, STEPS.merge[1] - 0.1]))
    // 3. The whole dashboard, frame and blocks together, shrinks into the comparison frame.
    const shrink = ease(progress(v, STEPS.compare))
    const appear = 0.96 + 0.04 * frameIn
    const k = mix(appear, g.scale, shrink)
    const centered = (g.shell.w * (1 - appear)) / 2
    const dx = mix(centered, g.frame.x - g.shell.x, shrink)
    const dy = mix((g.shell.h * (1 - appear)) / 2, g.frame.y - g.shell.y, shrink)
    shell.current!.style.opacity = String(frameIn)
    shell.current!.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${k})`

    blocks.current.forEach((block, index) => {
      if (!block) return
      const delay = index * STAGGER
      const t1 = ease(progress(v, [STEPS.fly[0] + 0.08 + delay, STEPS.fly[1] - 0.12 + delay]))
      const t2 = ease(progress(v, [STEPS.merge[0] + delay, STEPS.merge[1] - 0.2 + delay]))
      // It starts in the hero's frame and rides the hero up as the page scrolls, then settles into its bento cell.
      let p = mixPose({ ...g.start[index], y: g.start[index].y - g.height * fly }, pose(g.bento[index]), t1)
      // A small lift on the way, so a block travels on an arc rather than a ruler.
      p.y -= Math.sin(Math.PI * t1) * 32
      p = mixPose(p, pose(g.dash[index]), t2)
      if (shrink > 0) {
        const d = g.dash[index]
        p = {
          ...p,
          x: g.shell.x + dx + k * (d.x - g.shell.x),
          y: g.shell.y + dy + k * (d.y - g.shell.y),
          k,
        }
      }
      // The block is laid out at the size of the pose it is nearest to (frame, bento or dashboard) and scaled the rest
      // of the way, so moving costs no layout: it only resizes, once, halfway through each move. At rest it is laid
      // out at exactly its pose's size, as before.
      const layout = t2 > 0 ? (t2 < 0.5 ? g.bento[index] : g.dash[index]) : g.bento[index]
      const size = `${layout.w}px ${layout.h}px`
      if (blockSizes.current[index] !== size) {
        blockSizes.current[index] = size
        block.style.width = `${layout.w}px`
        block.style.height = `${layout.h}px`
      }
      const sx = (p.k * p.w) / (layout.w || 1)
      const sy = (p.k * p.h) / (layout.h || 1)
      const hw = (p.k * p.w) / 2
      const hh = (p.k * p.h) / 2
      block.style.transform = `translate3d(${p.x + hw}px, ${p.y + hh}px, 0) rotate(${p.r}deg) translate(${-hw}px, ${-hh}px) scale(${sx}, ${sy})`
      setWillChange(block, moving(t1) || moving(t2) || moving(shrink))
      // Written only when it changes: every attribute write restyles the block and its contents.
      const phase = t2 > 0 ? "dash" : t1 === 0 ? "hero" : t1 < 1 ? "fly" : "rest"
      if (block.dataset.phase !== phase) block.dataset.phase = phase
    })

    // 4. The comparison: the title arrives, then the default AI screen slides in from the left to the middle.
    const title = progress(v, [STEPS.compare[0] + 0.2, STEPS.compare[1]])
    head.current!.style.opacity = String(title)
    head.current!.style.transform = `translate3d(0, ${24 * (1 - ease(title))}px, 0)`
    if (title > 0 !== titleShownRef.current) {
      titleShownRef.current = title > 0
      setTitleShown(title > 0)
    }
    const reveal = ease(progress(v, STEPS.reveal))
    const done = reveal === 1
    if (done !== interactiveRef.current) {
      interactiveRef.current = done
      setInteractive(done)
      if (!done) {
        splitRef.current = 50
        setSplit(50)
      }
    }
    if (!beforeReadyRef.current && v >= STEPS.merge[0]) {
      beforeReadyRef.current = true
      setBeforeReady(true)
    }
    const shown = done ? splitRef.current : 50 * reveal
    // Kept visible at opacity 0 once mounted so the browser decodes the snapshot onto the GPU before reveal starts.
    before.current!.style.visibility = beforeReadyRef.current ? "visible" : "hidden"
    before.current!.style.opacity = shrink === 1 ? "1" : "0"
    handle.current!.style.opacity = String(reveal)
    const labelsIn = progress(v, [STEPS.reveal[1] - 0.2, STEPS.reveal[1]])
    labels.current!.style.opacity = String(labelsIn)
    pins.current!.style.opacity = String(labelsIn)
    setWillChange(hero.current, moving(fly))
    setWillChange(setupText.current, moving(fly) || moving(aside))
    setWillChange(shell.current, moving(frameIn) || moving(shrink))
    setWillChange(head.current, moving(title))
    // Pins are put on their elements once the comparison is in place, and again after every measure.
    if (labelsIn > 0 && pinsStale.current) {
      const container = pins.current!.querySelector<HTMLElement>('[data-slot="compare-pins"]')
      const placed = container ? placePins(container) : null
      if (placed) {
        pinXs.current = placed
        pinsStale.current = false
      }
    }
    applySplit(shown, g.frame, moving(reveal) || draggingRef.current)
  }, [applySplit, position])

  const measure = React.useCallback(() => {
    const stageEl = stage.current
    if (!stageEl || !hero.current || !shell.current) return
    for (const el of [hero.current, setupText.current, shell.current, head.current]) if (el) el.style.transform = ""
    const box = stageEl.getBoundingClientRect()
    const rel = (el: Element | null): Rect => {
      const r = el!.getBoundingClientRect()
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }
    }

    const slots = [...hero.current.querySelectorAll('[data-slot="hero-frame-slot"]')]
    const start = DASHBOARD_BLOCKS.map((id) => pose(rel(slots.find((slot) => (slot as HTMLElement).dataset.block === id) ?? null)))

    const shellRect = rel(shell.current)
    const headRect = rel(head.current)
    const gutter = 32
    // Room above the frame for the two labels, so neither covers a screen.
    const labelRow = labels.current!.offsetHeight
    const top = headRect.y + headRect.h + gutter / 2 + labelRow
    const room = { w: box.width - gutter * 4, h: box.height - top - gutter }
    const scale = Math.min(room.w / shellRect.w, room.h / shellRect.h)
    const frame = { w: shellRect.w * scale, h: shellRect.h * scale, x: 0, y: top }
    frame.x = (box.width - frame.w) / 2

    geometry.current = {
      height: box.height,
      width: box.width,
      top: parseFloat(getComputedStyle(stageEl).top) || 0,
      start,
      bento: bentoSlots.current.map(rel),
      dash: dashSlots.current.map(rel),
      shell: shellRect,
      frame,
      scale,
    }

    // The default AI snapshot fills the comparison frame directly (object-cover object-top-left).
    Object.assign(before.current!.style, {
      left: `${frame.x}px`,
      top: `${frame.y}px`,
      width: `${frame.w}px`,
      height: `${frame.h}px`,
    })
    Object.assign(handle.current!.style, { left: "0px", top: `${frame.y}px`, height: `${frame.h}px` })
    Object.assign(pins.current!.style, {
      left: `${frame.x}px`,
      top: `${frame.y}px`,
      width: `${frame.w}px`,
      height: `${frame.h}px`,
    })
    Object.assign(labels.current!.style, {
      left: `${frame.x}px`,
      top: `${frame.y - labelRow}px`,
      width: `${frame.w}px`,
    })
    pinsStale.current = true
    render()
  }, [render])

  React.useEffect(() => {
    if (!pinned) {
      geometry.current = null
      // Hand the layout back to the plain sections.
      for (const el of [hero.current, setupText.current, shell.current, head.current, ...blocks.current])
        el?.removeAttribute("style")
      blockSizes.current = []
      setReady(false)
      return
    }
    let frame = 0
    // Set once smooth scrolling reports a scroll: from then on it reports every one, the page's own included.
    let smooth = false
    const schedule = () => {
      if (smooth) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(render)
    }
    const remeasure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    measure()
    setReady(true)
    // Smooth scrolling moves the page inside its own frame and says so at once: drawing the scene right then keeps it
    // in step with the page, instead of a frame behind on the next scroll event.
    const now = () => {
      smooth = true
      cancelAnimationFrame(frame)
      render()
    }
    window.addEventListener(SMOOTH_SCROLL_EVENT, now)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", remeasure)
    const observer = new ResizeObserver(remeasure)
    if (stage.current) observer.observe(stage.current)
    // The header measures itself after mount, and the display face can change the hero's height once it loads.
    observer.observe(document.documentElement)
    void document.fonts?.ready.then(remeasure)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener(SMOOTH_SCROLL_EVENT, now)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", remeasure)
      observer.disconnect()
    }
  }, [pinned, measure, render])

  // Tabbing into a part of the scene that is off screen scrolls the page to where that part stands still. It runs
  // again a frame later, in case the browser scrolled the focused element into view itself after the focus event.
  const onFocus = (event: React.FocusEvent) => {
    const g = geometry.current
    const target = event.target as Node
    const stop = hero.current?.contains(target)
      ? FOCUS_STOPS.hero
      : setupText.current?.contains(target)
        ? FOCUS_STOPS.setup
        : handle.current?.contains(target)
          ? FOCUS_STOPS.compare
          : null
    if (!g || !stop) return
    const show = () => {
      const v = position()
      if (v === null || !root.current || (v >= stop.still[0] && v <= stop.still[1])) return
      const top = window.scrollY + root.current.getBoundingClientRect().top - g.top + stop.at * g.height
      window.scrollTo({ top, behavior: "instant" })
      render()
    }
    show()
    requestAnimationFrame(show)
  }

  const moveTo = (clientX: number) => {
    const g = geometry.current
    const stageLeft = dragStageLeft.current ?? stage.current?.getBoundingClientRect().left
    if (!g || stageLeft === undefined) return
    const next = clamp(((clientX - stageLeft - g.frame.x) / g.frame.w) * 100, 0, 100)
    splitRef.current = next
    applySplit(next, g.frame, true)
  }

  const endDrag = () => {
    draggingRef.current = false
    dragStageLeft.current = null
    setDragging(false)
    setSplit(splitRef.current)
    const g = geometry.current
    if (g) applySplit(splitRef.current, g.frame, false)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }
    const current = splitRef.current
    const next =
      event.key in keys ? current + keys[event.key] : event.key === "Home" ? 0 : event.key === "End" ? 100 : null
    if (next === null) return
    event.preventDefault()
    const clamped = clamp(next, 0, 100)
    splitRef.current = clamped
    setSplit(clamped)
    const g = geometry.current
    if (g) applySplit(clamped, g.frame, false)
  }

  const d = copy.dashboard
  return (
    <>
      <div
        ref={root}
        data-slot="home-scene"
        data-ready={ready ? "" : undefined}
        className="group/scene relative pin:h-[calc((100dvh-var(--site-header-height,3.5rem))*5.4)]"
      >
        <div
          ref={stage}
          onFocus={pinned ? onFocus : undefined}
          // Clipped below, but open upward by the header's height: what scrolls off the top passes under the header
          // and blurs there, like the rest of the page, instead of being cut at the header's edge (Joey, 2026-10-31).
          className="relative pin:sticky pin:top-(--site-header-height) pin:h-[calc(100dvh-var(--site-header-height,3.5rem))] pin:[clip-path:inset(calc(var(--site-header-height,3.5rem)*-1)_0_0_0)]"
        >
          <div data-slot="agent-pointer" aria-hidden="true" className="pointer-events-none absolute start-0 top-0 z-overlay opacity-0">
            <IconPointer size={20} className="fill-background-surface text-icon-primary" />
            <span className="ms-lg block rounded-element bg-accent px-sm py-2xs text-xs font-medium text-text-on-accent shadow-low">
              Agent
            </span>
          </div>
          <div ref={hero} className="pin:absolute pin:inset-0">
            <Hero lang={lang} copy={copy} />
          </div>

          {/* Pinned, this layer sits on the hero. The section and the full-height grid let the pointer through
              (a child keeps the default and would still cover the actions). The prompt stays invisible and
              ignores the pointer until the scene has placed it: until then it covers the headline. */}
          <section aria-labelledby="setup" className="pin:pointer-events-none pin:absolute pin:inset-0">
            <div className="mx-auto grid w-full max-w-6xl gap-2xl px-md pt-5xl pb-4xl md:px-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-3xl pin:pointer-events-none pin:h-full pin:py-xl">
              <div
                ref={setupText}
                data-slot="setup-text"
                className="flex min-w-0 flex-col justify-center pin:pointer-events-none pin:opacity-0 pin:group-data-ready/scene:pointer-events-auto pin:group-data-ready/scene:opacity-100"
              >
                <Reveal stagger className="flex flex-col gap-lg">
                  <h2 id="setup" {...revealItem(0)} className="font-display text-display-2 text-balance lg:-me-xl">
                    {copy.setup.title}
                  </h2>
                  <div {...revealItem(1)}>
                    <SetupLead lang={lang} lead={copy.prompt.lead} requirements={copy.requirements} />
                  </div>
                  <div {...revealItem(2)}>
                    <CopyPrompt copy={copy.prompt} migrate={{ lang, copy: copy.migrate }} />
                  </div>
                </Reveal>
              </div>
              {/* The bento. Pinned, its cells are only places to measure: the blocks fly over them. */}
              <div
                aria-hidden="true"
                inert
                data-slot="setup-bento"
                className={cn(
                  // Phones show the blocks as a row in the hero instead (HeroCards), so setup is only the prompt.
                  "hidden min-w-0 gap-md md:grid md:grid-cols-2",
                  "md:[grid-template-areas:'stats_stats''pipeline_types''contacts_contacts''owners_followups']",
                  "md:[grid-template-rows:minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1.9fr)_minmax(0,1.3fr)] md:h-[46rem]",
                  "pin:h-full pin:max-h-[52rem] pin:self-center",
                )}
              >
                {DASHBOARD_BLOCKS.map((id, index) => (
                  <div
                    key={id}
                    ref={(el) => {
                      bentoSlots.current[index] = el
                    }}
                    className={cn("relative min-h-0 min-w-0 pin:static", BENTO_AREA[id])}
                  >
                    <div
                      ref={(el) => {
                        blocks.current[index] = el
                      }}
                      data-slot="scene-block"
                      data-phase="hero"
                      style={pinned ? { zIndex: 1 } : undefined}
                      className={cn(
                        "group/block size-full rounded-container",
                        "pin:invisible pin:absolute pin:top-0 pin:left-0 pin:origin-top-left pin:group-data-ready/scene:visible",
                      )}
                    >
                      {/* The shadow sits on the card itself, so it arrives with the card and never before it. */}
                      <div
                        data-slot="scene-block-in"
                        className={cn(
                          "size-full rounded-container",
                          "pin:group-data-[phase=hero]/block:shadow-low pin:group-data-[phase=fly]/block:shadow-high pin:group-data-[phase=rest]/block:shadow-low",
                          "pin:transition-[opacity,translate,box-shadow] pin:duration-medium pin:ease-enter",
                          "pin:translate-y-(--spacing-2xl) pin:opacity-0",
                          "pin:group-data-ready/scene:translate-y-0 pin:group-data-ready/scene:opacity-100",
                        )}
                        style={{ transitionDelay: `calc(var(--duration-fast) * ${index * 0.4})` }}
                      >
                        <DashboardBlock id={id} lang={lang} copy={d} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Pinned only: the app frame the blocks grow into, and the comparison it shrinks into. The layer covers the
              setup step, so it lets the pointer through; only the handle takes it, once the comparison is in place. */}
          <div data-slot="compare-layer" className="pointer-events-none hidden pin:absolute pin:inset-0 pin:block">
            <div
              ref={head}
              aria-hidden={titleShown ? undefined : "true"}
              inert={!titleShown || undefined}
              className={cn(
                "absolute inset-x-0 top-0 flex flex-col items-center gap-sm px-xl pt-2xl text-center opacity-0",
                !titleShown && "invisible",
              )}
            >
              <h2 id="compare-scene" className="font-display text-display-2 text-balance">
                <TitleText>{copy.intro.title}</TitleText>
              </h2>
              <p className="max-w-2xl text-md text-text-secondary">{copy.intro.text}</p>
            </div>
            {/* A picture of the dashboard, as in the plain comparison: never read out, never in the tab order. */}
            <DashboardShell
              ref={shell}
              copy={d}
              decorative
              className="absolute inset-x-xl top-md bottom-xl mx-auto max-w-[88rem] origin-top-left opacity-0 shadow-high"
            >
              <div aria-hidden="true" className="grid min-h-0 flex-1 gap-x-md gap-y-xl" style={DASHBOARD_GRID}>
                {DASHBOARD_BLOCKS.map((id, index) => (
                  <div
                    key={id}
                    ref={(el) => {
                      dashSlots.current[index] = el
                    }}
                    style={gridArea(id)}
                    className="min-h-0 min-w-0"
                  />
                ))}
              </div>
            </DashboardShell>
            <div
              ref={before}
              aria-hidden="true"
              className="invisible absolute overflow-clip rounded-page border border-border opacity-0"
              style={{ zIndex: 2 }}
            >
              <div ref={beforeMask} className="size-full overflow-hidden">
                <div ref={beforeInner} className="size-full">
                  <DashboardBeforeScreen title={copy.intro.before} ready={beforeReady} />
                </div>
              </div>
            </div>
            <div
              ref={labels}
              className="pointer-events-none absolute flex items-center justify-between gap-md pb-sm opacity-0"
              style={{ zIndex: 3 }}
            >
              <Badge>{copy.intro.before}</Badge>
              <Badge variant="info">{copy.intro.after}</Badge>
            </div>
            {/* The numbered pins sit on the screens, under the handle, and show where it has uncovered them. */}
            <div ref={pins} className="pointer-events-none absolute opacity-0" style={{ zIndex: 3 }}>
              <ComparePins lit={lit} />
            </div>
            <div
              ref={handle}
              data-dragging={dragging || undefined}
              className={cn(
                "absolute w-0.5 -translate-x-1/2 bg-background-inverse opacity-0",
                interactive ? "pointer-events-auto cursor-ew-resize touch-pan-y" : "pointer-events-none",
              )}
              style={{ zIndex: 3 }}
              onPointerDown={(event) => {
                if (event.button !== 0) return
                event.currentTarget.setPointerCapture(event.pointerId)
                dragStageLeft.current = stage.current?.getBoundingClientRect().left ?? null
                draggingRef.current = true
                setDragging(true)
              }}
              onPointerMove={(event) => {
                if (draggingRef.current) moveTo(event.clientX)
              }}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              {/* A wide invisible grip around the line, so it is easy to catch. */}
              <span aria-hidden="true" className="absolute inset-y-0 -inset-x-4" />
              <div
                ref={slider}
                role="slider"
                // Always in the tab order: focusing it scrolls the comparison into place (onFocus above).
                tabIndex={0}
                aria-label={copy.intro.slider}
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(split)}
                aria-valuetext={copy.intro.sliderValue.replace("{n}", String(Math.round(split)))}
                onKeyDown={onKeyDown}
                className={cn(
                  "absolute top-1/2 left-1/2 flex size-element-lg -translate-1/2 items-center justify-center rounded-full",
                  "border border-border bg-background-raised text-icon-primary shadow-med",
                  "transition-control duration-fast ease-standard outline-hidden hover:overlay-hover focus-visible:focus-ring",
                  "motion-safe:in-data-dragging:scale-pressed",
                )}
              >
                <IconArrowsHorizontal size={16} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pinned, the comparison's notes follow the scene; unpinned, the comparison is its own section. */}
      <div className="mx-auto hidden w-full max-w-6xl gap-lg px-md pt-2xl md:px-xl pin:grid pin:grid-cols-2">
        <CompareNotes side="before" notes={copy.intro.beforeNotes} label={copy.intro.before} lit={lit.before} />
        <CompareNotes side="after" notes={copy.intro.afterNotes} label={copy.intro.after} lit={lit.after} />
      </div>
      <section aria-labelledby="compare" className="pin:hidden">
        <Reveal stagger className="mx-auto grid w-full max-w-6xl gap-2xl px-md py-4xl md:px-xl">
          <div className="flex min-w-0 flex-col gap-md">
            <h2 id="compare" {...revealItem(0)} className="font-display text-display-2 text-balance">
              <TitleText>{copy.intro.title}</TitleText>
            </h2>
            <p {...revealItem(1)} className="max-w-2xl text-md text-text-secondary">
              {copy.intro.text}
            </p>
          </div>
          <div {...revealItem(2)} className="min-w-0">
            <ComparePair
              before={<DashboardBeforeScreen title={copy.intro.before} />}
              after={<DashboardScreen lang={lang} copy={d} />}
              labels={copy.intro}
            />
          </div>
        </Reveal>
      </section>
    </>
  )
}
