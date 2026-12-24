"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { activeIndex } from "@/lib/active-heading"

const RAIL_INDENT = 12
const RAIL_GUTTER = 8
const RAIL_BEND = 10
const BEND_SAMPLES = 16
const GLOW_LENGTH = 28
const GLOW_ROOM = 24
const RAIL_WIDTH = RAIL_GUTTER * 2 + RAIL_INDENT

const linkClassName = [
  "relative block py-xs pr-sm text-sm text-text-secondary transition-control duration-fast ease-standard",
  "hover:text-text-primary aria-[current=true]:text-text-primary outline-hidden focus-visible:focus-ring",
].join(" ")

export type Outline = {
  id: string
  title: string
  children?: { id: string; title: string }[]
}[]
type Entry = { id: string; title: string; nested: boolean }
type Point = { x: number; y: number }
type Row = { top: number; bottom: number; x: number }

function cubic(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  }
}

function buildRail(rows: Row[]): { d: string; samples: Point[] } {
  if (!rows.length) return { d: "", samples: [] }
  let d = `M${rows[0].x} ${rows[0].top}`
  const samples: Point[] = [{ x: rows[0].x, y: rows[0].top }]
  rows.forEach((row, i) => {
    const prev = rows[i - 1]
    if (!prev || prev.x === row.x) return
    const p0 = { x: prev.x, y: row.top - RAIL_BEND }
    const p1 = { x: prev.x, y: row.top }
    const p2 = { x: row.x, y: row.top }
    const p3 = { x: row.x, y: row.top + RAIL_BEND }
    d += ` L${p0.x} ${p0.y} C${p1.x} ${p1.y} ${p2.x} ${p2.y} ${p3.x} ${p3.y}`
    for (let k = 0; k <= BEND_SAMPLES; k++) samples.push(cubic(p0, p1, p2, p3, k / BEND_SAMPLES))
  })
  const last = rows[rows.length - 1]
  d += ` L${last.x} ${last.bottom}`
  samples.push({ x: last.x, y: last.bottom })
  return { d, samples }
}

function xAt(points: Point[], y: number) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (y <= b.y) {
      const t = b.y === a.y ? 1 : Math.max(0, (y - a.y) / (b.y - a.y))
      return a.x + (b.x - a.x) * t
    }
  }
  return points[points.length - 1]?.x ?? 0
}

/** A duration custom property (`250ms` or `.25s`) in milliseconds, or 0 when it is not set. */
function durationMs(value: string) {
  const number = Number.parseFloat(value)
  if (!Number.isFinite(number)) return 0
  return value.trim().endsWith("ms") ? number : number * 1000
}

/**
 * The progress curve of a `cubic-bezier(x1, y1, x2, y2)` token, so the head eases like the CSS around it. Anything else
 * (an unset token, a keyword) falls back to an ease-out.
 */
export function easing(value: string): (t: number) => number {
  const match = /cubic-bezier\(([^)]+)\)/.exec(value)
  const points = match?.[1].split(",").map(Number)
  if (!points || points.length !== 4 || points.some((n) => !Number.isFinite(n))) return (t) => 1 - Math.pow(1 - t, 3)
  const [x1, y1, x2, y2] = points
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  return (t) => {
    // x(s) rises from 0 to 1, so halving finds the s whose x is t.
    let low = 0
    let high = 1
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2
      if (at(x1, x2, mid) < t) low = mid
      else high = mid
    }
    return at(y1, y2, (low + high) / 2)
  }
}

// Changes that come closer together than this are a scroll, which already moves the head continuously.
const SCROLL_CADENCE_MS = 100

// A jump (an anchor click) eases the head over duration-medium ease-standard. While the page scrolls the head follows
// the target in the same frame: a tween restarted on every scroll step would trail behind it.
export function useTween(target: number) {
  const [value, setValue] = React.useState(target)
  const current = React.useRef(target)
  const changedAt = React.useRef(0)
  React.useEffect(() => {
    const now = performance.now()
    const scrolling = now - changedAt.current < SCROLL_CADENCE_MS
    changedAt.current = now
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const style = getComputedStyle(document.documentElement)
    const duration = durationMs(style.getPropertyValue("--duration-medium"))
    const from = current.current
    if (scrolling || reduce || !duration || Math.abs(target - from) < 0.5) {
      current.current = target
      setValue(target)
      return
    }
    const ease = easing(style.getPropertyValue("--ease-standard"))
    const start = now
    let frame = requestAnimationFrame(function step(time) {
      const t = Math.min(1, Math.max(0, (time - start) / duration))
      current.current = t < 1 ? from + (target - from) * ease(t) : target
      setValue(current.current)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

export function useReading(ids: string[]) {
  const [state, setState] = React.useState({ active: 0, fraction: 0 })

  React.useEffect(() => {
    const headings = ids.map((id) => document.getElementById(id)).filter((h): h is HTMLElement => h !== null)
    if (!headings.length) return
    // The headings' own scroll-margin is where an anchor click lands them, so it is also where one becomes current.
    const margin = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 1
    let frame = 0
    const update = () => {
      frame = 0
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1
      const tops = headings.map((h) => h.getBoundingClientRect().top)
      const index = Math.max(0, activeIndex(tops, margin, atBottom))
      const active = Math.max(0, ids.indexOf(headings[index].id))
      const next = tops[index + 1]
      const fraction =
        atBottom || next === undefined ? 0 : Math.min(1, Math.max(0, (margin - tops[index]) / (next - tops[index])))
      setState((s) => (s.active === active && s.fraction === fraction ? s : { active, fraction }))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [ids])

  return state
}

export function OnThisPage({
  sections,
  label = "On this page",
  className,
}: {
  sections: Outline
  label?: string
  className?: string
}) {
  const entries = React.useMemo<Entry[]>(
    () =>
      sections.flatMap((s) => [
        { id: s.id, title: s.title, nested: false },
        ...(s.children ?? []).map((c) => ({
          id: c.id,
          title: c.title,
          nested: true,
        })),
      ]),
    [sections],
  )
  const ids = React.useMemo(() => entries.map((e) => e.id), [entries])
  const { active, fraction } = useReading(ids)
  const [clicked, setClicked] = React.useState<string | undefined>()
  const current = clicked ?? ids[active]

  React.useEffect(() => setClicked(undefined), [active])

  const listRef = React.useRef<HTMLUListElement>(null)
  const svgId = React.useId()
  const [rows, setRows] = React.useState<Row[]>([])
  const [height, setHeight] = React.useState(0)

  // Link heights change after the web font loads and when a title wraps, so the rail is measured again whenever any
  // link resizes, not only on mount.
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      const links = Array.from(list.querySelectorAll<HTMLElement>("a"))
      setRows(
        links.map((link, i) => ({
          top: link.offsetTop,
          bottom: link.offsetTop + link.offsetHeight,
          x: RAIL_GUTTER + (entries[i]?.nested ? RAIL_INDENT : 0) + 0.5,
        })),
      )
      setHeight(list.offsetHeight)
    }
    measure()
    document.fonts?.ready.then(measure)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    list.querySelectorAll("a").forEach((link) => observer.observe(link))
    return () => observer.disconnect()
  }, [entries])

  const { d: path, samples } = React.useMemo(() => buildRail(rows), [rows])
  const centers = rows.map((r) => (r.top + r.bottom) / 2)
  const here = centers[active] ?? 0
  const next = centers[active + 1]
  const head = useTween(next === undefined ? here : here + (next - here) * fraction)
  const headX = xAt(samples, head)

  // A CSS drop-shadow on an SVG element only paints inside its own box plus 10%, which crops the glow of a 6px dot,
  // so the glow is an SVG filter, and the filter and mask regions are declared with room around the rail.
  const region = {
    x: -GLOW_ROOM,
    y: -GLOW_ROOM,
    width: RAIL_WIDTH + GLOW_ROOM * 2,
    height: height + GLOW_ROOM * 2,
  }

  return (
    <aside
      className={cn(
        "sticky top-[calc(var(--site-header-height,8rem)+var(--spacing-lg))] hidden max-h-[calc(100dvh-var(--site-header-height,8rem)-var(--spacing-2xl))] w-[calc(14rem+var(--spacing-lg))] shrink-0 self-start overflow-y-auto -ml-lg pl-lg xl:block",
        className,
      )}
    >
      <nav aria-label={label} className="flex flex-col gap-sm">
        <p className="text-xs font-medium text-text-secondary">{label}</p>
        <ul ref={listRef} className="relative">
          {rows.length > 0 && (
            <svg
              aria-hidden
              width={RAIL_WIDTH}
              height={height}
              className="pointer-events-none absolute left-0 top-0 overflow-visible"
            >
              <defs>
                <clipPath id={`${svgId}-read`}>
                  <rect x={-GLOW_ROOM} y={-GLOW_ROOM} width={region.width} height={Math.max(head, 0) + GLOW_ROOM} />
                </clipPath>
                <linearGradient
                  id={`${svgId}-fade`}
                  gradientUnits="userSpaceOnUse"
                  x1={0}
                  y1={head - GLOW_LENGTH}
                  x2={0}
                  y2={head}
                >
                  <stop offset="0" style={{ stopColor: "currentColor", stopOpacity: 0 }} />
                  <stop offset="1" style={{ stopColor: "currentColor", stopOpacity: 1 }} />
                </linearGradient>
                <mask id={`${svgId}-head`} maskUnits="userSpaceOnUse" {...region} style={{ maskType: "alpha" }}>
                  <rect
                    x={-GLOW_ROOM}
                    y={head - GLOW_LENGTH}
                    width={region.width}
                    height={GLOW_LENGTH + GLOW_ROOM}
                    fill={`url(#${svgId}-fade)`}
                  />
                </mask>
                <filter id={`${svgId}-glow`} filterUnits="userSpaceOnUse" {...region}>
                  <feGaussianBlur in="SourceGraphic" stdDeviation={2} result="near" />
                  <feGaussianBlur in="SourceGraphic" stdDeviation={5} result="far" />
                  <feMerge>
                    <feMergeNode in="far" />
                    <feMergeNode in="near" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path d={path} fill="none" strokeWidth={1} className="stroke-border" />
              <path d={path} fill="none" strokeWidth={1} clipPath={`url(#${svgId}-read)`} className="stroke-accent" />
              <g mask={`url(#${svgId}-head)`}>
                <g filter={`url(#${svgId}-glow)`}>
                  <path
                    d={path}
                    fill="none"
                    strokeWidth={1}
                    clipPath={`url(#${svgId}-read)`}
                    className="stroke-accent"
                  />
                </g>
              </g>
              <circle cx={headX} cy={head} r={3} filter={`url(#${svgId}-glow)`} className="fill-accent" />
            </svg>
          )}
          {entries.map((e, i) => (
            <li key={e.id}>
              <a
                href={`#${e.id}`}
                aria-current={current === e.id ? "true" : undefined}
                onClick={() => setClicked(e.id)}
                className={cn(
                  linkClassName,
                  e.nested ? "pl-[calc(var(--spacing-xl)+var(--spacing-md))]" : "pl-xl",
                  i < active && current !== e.id && "text-text-tertiary",
                )}
              >
                {e.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
