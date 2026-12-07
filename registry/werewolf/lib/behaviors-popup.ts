import * as React from "react"

import { useControllableState } from "@/registry/werewolf/lib/behaviors-state"

export type DismissReason = "escape" | "outside"

export type DismissOptions = {
  /** Listens only while true, usually while the layer is open. */
  enabled: boolean
  /** Elements that count as inside: the layer, and usually the trigger that opens it. */
  inside: readonly React.RefObject<Element | null>[]
  onDismiss: (reason: DismissReason, event: Event) => void
  escape?: boolean
  outside?: boolean
}

/**
 * Closes a layer on Escape or on a press outside it. A press counts as outside when it lands in none of the `inside`
 * elements. Escape is handled once, by the layer opened last, because each listener stops the key it handled.
 */
export function useDismiss({ enabled, inside, onDismiss, escape = true, outside = true }: DismissOptions) {
  const latest = React.useRef({ inside, onDismiss })
  latest.current = { inside, onDismiss }

  React.useEffect(() => {
    if (!enabled) return
    const pointer = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (latest.current.inside.some((ref) => ref.current?.contains(target))) return
      latest.current.onDismiss("outside", event)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      event.preventDefault()
      latest.current.onDismiss("escape", event)
    }
    if (outside) document.addEventListener("pointerdown", pointer)
    if (escape) document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", pointer)
      document.removeEventListener("keydown", key)
    }
  }, [enabled, escape, outside])
}

export type PopupRole = "dialog" | "menu" | "listbox" | "tree" | "grid" | "true"

export type PopupOptions = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** What the trigger opens, for `aria-haspopup`. */
  role?: PopupRole
  /** Id of the layer, for `aria-controls`. Generated when left out. */
  id?: string
  dismiss?: { escape?: boolean; outside?: boolean }
  /** Returns focus to the trigger when the layer closes with focus inside it. Default true. */
  restoreFocus?: boolean
}

/**
 * Open state and wiring for a trigger and the layer it opens, for layers that are not built on the overlay primitives:
 * the trigger's `aria-expanded`, `aria-controls` and `aria-haspopup`, a press that toggles, Escape and outside presses
 * that close, and focus back on the trigger when the layer closes with focus inside it.
 */
export function usePopup({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  role = "dialog",
  id,
  dismiss = {},
  restoreFocus = true,
}: PopupOptions = {}) {
  const generated = React.useId()
  const popupId = id ?? `${generated}_popup`
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const popupRef = React.useRef<HTMLElement | null>(null)

  const close = React.useCallback(
    (reason?: DismissReason) => {
      const popup = popupRef.current
      const focusInside = popup?.contains(popup.ownerDocument.activeElement) ?? false
      setOpen(false)
      if (restoreFocus && (focusInside || reason === "escape")) triggerRef.current?.focus()
    },
    [restoreFocus, setOpen]
  )

  useDismiss({
    enabled: open,
    inside: [triggerRef, popupRef],
    onDismiss: (reason) => close(reason),
    escape: dismiss.escape,
    outside: dismiss.outside,
  })

  return {
    open,
    setOpen,
    close: () => close(),
    toggle: () => (open ? close() : setOpen(true)),
    getTriggerProps: <T extends React.HTMLAttributes<HTMLElement>>(props: T = {} as T) => ({
      ...props,
      ref: (element: HTMLElement | null) => {
        triggerRef.current = element
      },
      "aria-expanded": open,
      "aria-controls": popupId,
      "aria-haspopup": role,
      "data-state": open ? "open" : "closed",
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        props.onClick?.(event)
        if (event.defaultPrevented) return
        if (open) close()
        else setOpen(true)
      },
    }),
    getPopupProps: <T extends React.HTMLAttributes<HTMLElement>>(props: T = {} as T) => ({
      ...props,
      ref: (element: HTMLElement | null) => {
        popupRef.current = element
      },
      id: popupId,
      "data-state": open ? "open" : "closed",
    }),
  }
}

const SKIP_HIDE = new Set(["SCRIPT", "STYLE", "LINK", "META", "HEAD", "NOSCRIPT", "TEMPLATE", "BASE"])

function inertIsSupported() {
  return typeof HTMLElement !== "undefined" && "inert" in HTMLElement.prototype
}

type HideEntry = { count: number; previous: string | null; attribute: "inert" | "aria-hidden" }

const hideCounts = new WeakMap<Element, HideEntry>()

function claimHide(element: Element) {
  const existing = hideCounts.get(element)
  if (existing) {
    existing.count += 1
    return true
  }
  // Already hidden by another library or by the page itself: leave it, and do not restore it later.
  if (element.hasAttribute("inert") || element.getAttribute("aria-hidden") === "true") return false
  const attribute = inertIsSupported() ? "inert" : "aria-hidden"
  hideCounts.set(element, { count: 1, previous: element.getAttribute(attribute), attribute })
  element.setAttribute(attribute, attribute === "inert" ? "" : "true")
  return true
}

function releaseHide(element: Element) {
  const existing = hideCounts.get(element)
  if (!existing) return
  existing.count -= 1
  if (existing.count > 0) return
  hideCounts.delete(element)
  if (existing.previous === null) element.removeAttribute(existing.attribute)
  else element.setAttribute(existing.attribute, existing.previous)
}

export type HideOthersOptions = {
  enabled: boolean
  /** Elements that stay visible, usually the open layer (and any other portals of the same layer). */
  inside: readonly React.RefObject<Element | null>[]
}

/**
 * Hides the rest of the page from assistive tech while a modal layer is open, by marking sibling subtrees `inert`
 * (or `aria-hidden` where `inert` is missing). The `inside` elements and their ancestors stay visible. A subtree
 * another layer already hid is left as it is, and a second call only increments a count so closing one layer does
 * not reveal what the other still needs hidden.
 */
export function useHideOthers({ enabled, inside }: HideOthersOptions) {
  const latest = React.useRef(inside)
  latest.current = inside

  React.useLayoutEffect(() => {
    if (!enabled) return
    const targets = latest.current.map((ref) => ref.current).filter((node): node is Element => node != null)
    if (targets.length === 0) return
    const keep = new Set<Element>(targets)
    for (const target of targets) {
      let ancestor = target.parentElement
      while (ancestor) {
        keep.add(ancestor)
        ancestor = ancestor.parentElement
      }
    }
    const claimed: Element[] = []
    for (const target of targets) {
      let current: Element | null = target
      while (current) {
        const parent: Element | null = current.parentElement
        if (!parent) break
        for (const sibling of Array.from(parent.children)) {
          if (keep.has(sibling) || SKIP_HIDE.has(sibling.tagName)) continue
          if (claimHide(sibling)) claimed.push(sibling)
        }
        current = parent
      }
    }
    return () => {
      for (const element of claimed) releaseHide(element)
    }
  }, [enabled])
}

type ScrollLock = { count: number; paddingRight: string; rootOverflow: string }

let scrollLock: ScrollLock | null = null

/**
 * Locks page scroll while a modal layer is open. Only the root element (`<html>`) gets `overflow: hidden` — setting it
 * on `<body>` too turns `<body>` into its own scroll container (`scrollTop: 0`), which unsticks `position: sticky`
 * headers and shifts their menus off-screen when the page is scrolled. The scrollbar's width is added to `<body>`'s
 * padding-right so the layout does not shift; both go back to their previous inline values when the last lock is
 * released.
 */
export function useScrollLock(enabled: boolean) {
  React.useLayoutEffect(() => {
    if (!enabled) return
    const body = document.body
    const root = document.documentElement
    if (!scrollLock) {
      const scrollbar = window.innerWidth - root.clientWidth
      const padding = parseFloat(getComputedStyle(body).paddingRight) || 0
      scrollLock = {
        count: 0,
        paddingRight: body.style.paddingRight,
        rootOverflow: root.style.overflow,
      }
      root.style.overflow = "hidden"
      if (scrollbar > 0) body.style.paddingRight = `${padding + scrollbar}px`
    }
    scrollLock.count += 1
    return () => {
      if (!scrollLock) return
      scrollLock.count -= 1
      if (scrollLock.count > 0) return
      body.style.paddingRight = scrollLock.paddingRight
      root.style.overflow = scrollLock.rootOverflow
      scrollLock = null
    }
  }, [enabled])
}
