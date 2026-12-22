"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

export const markSwapClassName = "grid min-w-0 *:col-start-1 *:row-start-1"
// A hidden spinner pauses instead of stopping, so it holds its angle while it fades.
export const markClassName =
  "flex min-w-0 items-center justify-center transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0 not-data-current:opacity-0 not-data-current:**:[animation-play-state:paused]"

type MarkSwapProps = {
  /** Names what shows now. A new name cross-fades to the new children. */
  mark: string
  className?: string
  markClassName?: string
  children: React.ReactNode
}

/**
 * Changes an icon or a line of text in place: every mark shown so far stays mounted in one cell, and only the current
 * one is visible and reachable. A mark that has not shown yet is not rendered. Give the state its words outside it.
 */
function MarkSwap({ mark, className, markClassName: itemClassName, children }: MarkSwapProps) {
  const [first] = React.useState(mark)
  const [shown, setShown] = React.useState([mark])
  if (!shown.includes(mark)) setShown([...shown, mark])
  const last = React.useRef<Record<string, React.ReactNode>>({})
  React.useLayoutEffect(() => {
    last.current[mark] = children
  }, [mark, children])

  return React.createElement(
    "span",
    { "data-slot": "mark-swap", className: cn(markSwapClassName, className) },
    shown.map((name) =>
      React.createElement(
        "span",
        {
          key: name,
          "data-slot": "mark",
          "data-current": name === mark || undefined,
          "data-initial": name === first || undefined,
          "aria-hidden": name === mark ? undefined : true,
          inert: name === mark ? undefined : true,
          className: cn(markClassName, itemClassName),
        },
        name === mark ? children : last.current[name],
      ),
    ),
  )
}

export { MarkSwap, type MarkSwapProps }
