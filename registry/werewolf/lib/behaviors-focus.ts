import * as React from "react"

import { moveIndex, type BehaviorDirection } from "@/registry/werewolf/lib/behaviors"
import { readDirection } from "@/registry/werewolf/lib/behaviors-state"

/**
 * Lets a group that already moves focus with the arrow keys (Toolbar) tell a nested group (ToggleGroup) to leave the
 * keys to it, so the whole row keeps one Tab stop.
 */
export const CompositeFocusContext = React.createContext(false)

export function useInsideCompositeFocus() {
  return React.useContext(CompositeFocusContext)
}

const FOCUSABLE = [
  "button:not([disabled])",
  "a[href]",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([disabled])",
].join(",")

const TEXT_INPUT = /^(?:text|search|email|url|tel|password|number)$/

function keepsArrowKeys(target: Element) {
  if (target instanceof HTMLTextAreaElement || (target as HTMLElement).isContentEditable) return true
  return target instanceof HTMLInputElement && TEXT_INPUT.test(target.type)
}

export type CompositeFocusOptions = {
  orientation?: "horizontal" | "vertical"
  loop?: boolean
  /** Read from the container's computed direction when left out. */
  dir?: BehaviorDirection
  /** Items that take part. Default: every focusable element inside that is not in a nested composite. */
  itemSelector?: string
}

/**
 * One Tab stop for a container of arbitrary focusable children (a toolbar of buttons, toggles and toggle groups): the
 * arrow keys, Home and End move focus between them in DOM order, the last focused one keeps `tabIndex=0` and the rest get
 * -1. Text fields keep their own arrow keys.
 */
export function useCompositeFocus<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  { orientation = "horizontal", loop = true, dir, itemSelector = FOCUSABLE }: CompositeFocusOptions = {}
) {
  const active = React.useRef<Element | null>(null)

  const items = React.useCallback(() => {
    const container = ref.current
    if (!container) return []
    return Array.from(container.querySelectorAll<HTMLElement>(itemSelector)).filter(
      (item) =>
        item.closest("[data-composite-focus]") === container &&
        item.getAttribute("aria-disabled") !== "true" &&
        !item.hasAttribute("data-composite-skip")
    )
  }, [ref, itemSelector])

  const sync = React.useCallback(() => {
    const list = items()
    if (list.length === 0) return
    const current = list.find((item) => item === active.current) ?? list[0]
    active.current = current
    for (const item of list) item.tabIndex = item === current ? 0 : -1
  }, [items])

  React.useLayoutEffect(() => {
    sync()
    const container = ref.current
    if (!container || typeof MutationObserver === "undefined") return
    const observer = new MutationObserver(sync)
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "aria-disabled"] })
    return () => observer.disconnect()
  }, [ref, sync])

  const onFocus = (event: React.FocusEvent<T>) => {
    const list = items()
    const target = list.find((item) => item === event.target || item.contains(event.target as Node))
    if (!target || target === active.current) return
    active.current = target
    for (const item of list) item.tabIndex = item === target ? 0 : -1
  }

  const onKeyDown = (event: React.KeyboardEvent<T>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as Element
    if (keepsArrowKeys(target)) return
    const list = items()
    const index = list.findIndex((item) => item === target || item.contains(target))
    if (index === -1) return
    const next = moveIndex(index, list.length, event.key, {
      orientation,
      loop,
      dir: dir ?? readDirection(ref.current),
    })
    if (next === null) return
    event.preventDefault()
    if (next === index) return
    active.current = list[next]
    for (const item of list) item.tabIndex = item === list[next] ? 0 : -1
    list[next].focus()
  }

  return {
    containerProps: { "data-composite-focus": "", onFocus, onKeyDown },
  }
}
