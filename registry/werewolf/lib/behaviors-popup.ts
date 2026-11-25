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
