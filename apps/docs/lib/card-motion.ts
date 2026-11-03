"use client"

// Motion helpers of the library (the favorite button's pop): the reader's reduced motion setting, and the motion tokens
// read from the page, so durations and easing follow the theme. The card to page motion was removed with the modal
// item page (Joey, 2026-11-03).

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || fallback
}

const ms = (value: string) => Number.parseFloat(value) * (value.endsWith("ms") ? 1 : 1000)

export function motionTokens() {
  return {
    fast: ms(token("duration-fast", "160ms")),
    medium: ms(token("duration-medium", "250ms")),
    slow: ms(token("duration-slow", "400ms")),
    enter: token("ease-enter", "ease-out"),
    exit: token("ease-exit", "ease-in"),
    standard: token("ease-standard", "ease"),
  }
}
