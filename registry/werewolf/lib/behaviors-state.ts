import * as React from "react"

/**
 * State that the caller can own (`value` set) or leave to the component (`defaultValue`). The setter calls `onChange`
 * either way, so a controlled caller sees every change it is asked to make.
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T
  defaultValue: T
  onChange?: (value: T) => void
}): [T, (next: T | ((current: T) => T)) => void] {
  const [inner, setInner] = React.useState(defaultValue)
  const controlled = value !== undefined
  const current = controlled ? (value as T) : inner
  const latest = React.useRef(current)
  latest.current = current
  const onChangeRef = React.useRef(onChange)
  onChangeRef.current = onChange

  const set = React.useCallback(
    (next: T | ((current: T) => T)) => {
      const resolved = typeof next === "function" ? (next as (current: T) => T)(latest.current) : next
      if (Object.is(resolved, latest.current)) return
      latest.current = resolved
      if (!controlled) setInner(resolved)
      onChangeRef.current?.(resolved)
    },
    [controlled]
  )

  return [current, set]
}

/** Reads the writing direction an element renders in, so arrow keys and drags follow it. */
export function readDirection(element: Element | null | undefined): "ltr" | "rtl" {
  if (!element || typeof getComputedStyle === "undefined") return "ltr"
  return (getComputedStyle(element).direction || element.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")) === "rtl" ? "rtl" : "ltr"
}
