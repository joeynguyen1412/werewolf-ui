"use client"

import * as React from "react"

// The site settings change token values at runtime: the accent and density pickers swap a <style> in <head>, the theme
// picker sets data-theme, and touch screens get their own sizes. Printed values re-read the variable on each of those.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  observer.observe(document.head, { childList: true, subtree: true, characterData: true })
  const coarse = window.matchMedia("(pointer: coarse)")
  coarse.addEventListener("change", onChange)
  return () => {
    observer.disconnect()
    coarse.removeEventListener("change", onChange)
  }
}

// The CSS build writes 3- and 4-digit hex where the JSON has 6 and 8 digits; print the JSON form. Also inside a value
// with several colors, such as a dark shadow with its edge layer.
const longHex = (value: string) =>
  value.replace(/#([0-9a-f]{3,4})(?![0-9a-f])/gi, (_, hex: string) => `#${[...hex].map((c) => c + c).join("")}`)

/**
 * A token's value as the page applies it now. Server markup shows the built value. With `mode`, the value is read
 * inside that theme, for dark and light columns.
 */
export function LiveTokenValue({ token, fallback, mode }: { token: string; fallback: string; mode?: "dark" | "light" }) {
  const probe = React.useRef<HTMLSpanElement>(null)
  const [value, setValue] = React.useState(fallback)

  React.useEffect(() => {
    const read = () => {
      if (!probe.current) return
      setValue(longHex(getComputedStyle(probe.current).getPropertyValue(`--${token}`).trim()) || fallback)
    }
    read()
    return subscribe(read)
  }, [token, fallback])

  return (
    <span ref={probe} data-theme={mode}>
      {value}
    </span>
  )
}
