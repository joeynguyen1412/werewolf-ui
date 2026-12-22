"use client"

import * as React from "react"

import { useInitial, usePresence } from "@/registry/werewolf/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"

// It clips only while it moves: once settled, a focus ring or a shadow inside shows in full.
export const revealClassName = [
  "min-w-0 overflow-hidden data-settled:overflow-visible",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

type RevealProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  open: boolean
  /** The part itself mounts to arrive, as a new row does. Without it, what is open at the first render shows at once. */
  arrives?: boolean
  as?: "div" | "li"
  onClosed?: () => void
  children: React.ReactNode
}

/**
 * A block that opens its own space and gives it back, so what sits below moves with it. Closing, it keeps what it last
 * showed, out of reach. In a parent with a gap, take the gap back with a negative margin and pad the content instead
 * (`-mt-sm *:pt-sm`), so nothing jumps when it mounts or leaves.
 */
function Reveal({ open, arrives = false, as = "div", onClosed, className, children, ...props }: RevealProps) {
  const ref = React.useRef<HTMLElement>(null)
  const mounted = usePresence(open, ref)
  const [late] = React.useState(arrives)
  const initial = useInitial(open) && !late
  const [settled, setSettled] = React.useState(false)
  if (!open && settled) setSettled(false)
  const last = React.useRef<React.ReactNode>(null)
  React.useLayoutEffect(() => {
    if (open) last.current = children
  }, [open, children])
  const closed = React.useRef(onClosed)
  closed.current = onClosed
  React.useEffect(() => {
    if (!open && !mounted) closed.current?.()
  }, [open, mounted])

  if (!mounted) return null
  return React.createElement(
    as,
    {
      "data-slot": "reveal",
      ...props,
      ref,
      "data-state": open ? "open" : "closed",
      "data-initial": initial || undefined,
      "data-settled": initial || (open && settled) || undefined,
      "aria-hidden": open ? undefined : true,
      inert: !open || undefined,
      className: cn(revealClassName, className),
      onTransitionEnd: (event: React.TransitionEvent) => {
        if (open && event.target === event.currentTarget) setSettled(true)
      },
    } as React.HTMLAttributes<HTMLElement>,
    React.createElement("div", null, open ? children : last.current),
  )
}

/** Puts each item that just left the list back after the one it followed. */
export function withLeaving<T>(shown: readonly T[], items: readonly T[], keyOf: (item: T) => string): T[] {
  const live = new Set(items.map(keyOf))
  const result = [...items]
  shown.forEach((item, index) => {
    if (live.has(keyOf(item))) return
    const previous = index > 0 ? keyOf(shown[index - 1]) : undefined
    result.splice(result.findIndex((other) => keyOf(other) === previous) + 1, 0, item)
  })
  return result
}

/** The items to draw, with the ones that are leaving, and a function that drops those once their Reveal has closed. */
export function useLeaving<T>(items: readonly T[], keyOf: (item: T) => string) {
  const [shown, setShown] = React.useState<readonly T[]>(items)
  const next = withLeaving(shown, items, keyOf)
  if (next.length !== shown.length || next.some((item, index) => item !== shown[index])) setShown(next)
  const forget = React.useCallback((gone: (item: T) => boolean) => setShown((all) => all.filter((item) => !gone(item))), [])
  return [next, forget] as const
}

export { Reveal, type RevealProps }
