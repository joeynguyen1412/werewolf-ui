import * as React from "react"

export type PresenceOptions = {
  /** False removes a closed element at once under reduced motion, without its closing fade. Default true. */
  exitUnderReducedMotion?: boolean
}

/** Keeps a closing element mounted until its exit animation ends, so data-[state=closed]:animate-exit-<motion> can play. */
export function usePresence(
  open: boolean,
  nodeRef: React.RefObject<HTMLElement | null>,
  { exitUnderReducedMotion = true }: PresenceOptions = {},
) {
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)

  React.useLayoutEffect(() => {
    if (open || !mounted) return
    const node = nodeRef.current
    const skip = !exitUnderReducedMotion && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || skip || !animation || animation === "none") {
      setMounted(false)
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target === node) setMounted(false)
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
    return () => {
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
    }
  }, [open, mounted, nodeRef, exitUnderReducedMotion])

  return mounted
}

/**
 * True while something that was on at the first render stays on: a panel open by default, a preset check. Put it on the
 * element as data-initial and write its entrance with not-data-initial:starting, because a starting style also runs when
 * the page first draws. The server renders the attribute too, so the entrance never plays before hydration.
 */
export function useInitial(on: boolean) {
  const [initial, setInitial] = React.useState(on)
  if (initial && !on) setInitial(false)
  return initial && on
}
