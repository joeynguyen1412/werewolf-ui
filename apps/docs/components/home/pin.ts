"use client"

import * as React from "react"

/**
 * Wide, tall enough and motion allowed: where the homepage pins scenes while the page scrolls. The same query as the
 * `pin:` variant in globals.css, so a script and the styles agree on whether a scene is pinned.
 */
export const PIN_QUERY = "(width >= 64rem) and (height >= 40rem) and (prefers-reduced-motion: no-preference)"

export function usePinned() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(PIN_QUERY)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => window.matchMedia(PIN_QUERY).matches,
    () => false,
  )
}

const REDUCED = "(prefers-reduced-motion: reduce)"

/** True when the reader asks for less motion. Server render and first paint assume yes, so nothing moves before it is known. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => {}
      const query = window.matchMedia(REDUCED)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => typeof window.matchMedia === "function" && window.matchMedia(REDUCED).matches,
    () => true,
  )
}
