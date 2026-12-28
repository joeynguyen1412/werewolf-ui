import { shallowRef, type HTMLAttributes, type InjectionKey, type Ref, type VNode } from "vue"
import { IconAlertCircle, IconAlertTriangle, IconCircleCheck, IconInfoCircle } from "@tabler/icons-vue"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Toast } from "./Toast.vue"
export { default as ToastTitle } from "./ToastTitle.vue"
export { default as ToastDescription } from "./ToastDescription.vue"
export { default as ToastAction } from "./ToastAction.vue"
export { default as ToastClose } from "./ToastClose.vue"
export { default as Toaster } from "./Toaster.vue"

// Token bindings mirror components/toast.spec.json. A short message about something the user just did, on the raised
// surface with a border and a medium shadow, stacked in a corner or at the top or bottom center of the screen. A status
// shows as an icon in its text color; the surface stays neutral.
export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"

export const TOAST_POSITIONS: readonly ToastPosition[] = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"]

export const toastViewportBaseClassName = "pointer-events-none fixed z-toast flex max-h-dvh w-full max-w-panel-md flex-col gap-sm p-lg outline-hidden"

const safeBottom = "pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]"
const safeTop = "pt-[calc(var(--spacing-lg)+var(--spacing-safe-top))]"
const safeSides = "pl-[calc(var(--spacing-lg)+var(--spacing-safe-left))] pr-[calc(var(--spacing-lg)+var(--spacing-safe-right))]"

export const toastViewportPositionClassNames: Record<ToastPosition, string> = {
  "bottom-right": `end-0 bottom-0 ${safeBottom} ${safeSides}`,
  "bottom-left": `start-0 bottom-0 ${safeBottom} ${safeSides}`,
  "bottom-center": `inset-x-0 bottom-0 mx-auto ${safeBottom} ${safeSides}`,
  "top-right": `end-0 top-0 ${safeTop} ${safeSides}`,
  "top-left": `start-0 top-0 ${safeTop} ${safeSides}`,
  "top-center": `inset-x-0 top-0 mx-auto ${safeTop} ${safeSides}`,
}

export const toastViewportClassName = `${toastViewportBaseClassName} ${toastViewportPositionClassNames["bottom-right"]}`

// A toast rises in from the edge it sits on and leaves the way a swipe dismisses it: sideways in a corner, back to the
// edge at the center. Written out in full so Tailwind finds each class.
export const toastMotionClassNames: Record<ToastPosition, string> = {
  "bottom-right": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-right",
  "bottom-left": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-left",
  "bottom-center": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-bottom",
  "top-right": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-right",
  "top-left": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-left",
  "top-center": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
}

export const SWIPE_DIRECTIONS = {
  "bottom-right": "right",
  "top-right": "right",
  "bottom-left": "left",
  "top-left": "left",
  "bottom-center": "down",
  "top-center": "up",
} as const satisfies Record<ToastPosition, "right" | "left" | "up" | "down">

export const toastBaseClassName = [
  // Icon, text and buttons share the toast's horizontal center line. With a description the icon stays level with the
  // title instead.
  "pointer-events-auto relative flex w-full items-center has-data-[slot=toast-description]:items-start gap-md",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md font-sans text-text-primary shadow-med",
  // Rises in from its edge on open, only when the user allows motion; otherwise it fades in. While swiped it follows the
  // finger with no transition, and a swipe let go too early springs back.
  // In a stack the toasts also slide and shrink as they move back and forward; under reduced motion they jump instead.
  "transition-[opacity] duration-medium ease-enter motion-safe:transition-[translate,scale,opacity]",
  "starting:opacity-0",
  "data-[swipe=move]:transition-none",
  // A spread stack bridges the gap to the next toast, so the pointer can cross it without collapsing the stack.
  "data-stack-behind:after:absolute data-stack-behind:after:inset-x-0 data-stack-behind:after:top-full data-stack-behind:after:h-(--spacing-md)",
  "in-data-[position^=top]:data-stack-behind:after:top-auto in-data-[position^=top]:data-stack-behind:after:bottom-full",
].join(" ")

export const toastClassName = `${toastBaseClassName} ${toastMotionClassNames["bottom-right"]}`

// Stack mode: every toast sits in the same grid cell at the edge of the Toaster, the newest in front. Each older one
// shrinks from the edge it hangs on and peeks out beyond the one in front of it.
export const toastStackClassName = "grid items-end *:col-start-1 *:row-start-1 *:origin-top"
export const toastStackTopClassName = "grid items-start *:col-start-1 *:row-start-1 *:origin-bottom"

// The status icon sits in a box one title line tall, so it lines up with the first line however the text wraps.
const toastIconCva = cva("flex h-lh shrink-0 items-center text-sm", {
  variants: {
    variant: {
      default: "",
      success: "[&_svg]:text-text-success",
      danger: "[&_svg]:text-text-danger",
      warning: "[&_svg]:text-text-warning",
      info: "[&_svg]:text-text-info",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

export const toastIconVariants = (...args: Parameters<typeof toastIconCva>) => cn(toastIconCva(...args))

export const toastTextClassName = "flex min-w-0 flex-1 flex-col gap-xs"
export const toastTitleClassName = "text-sm font-medium text-text-primary"
export const toastDescriptionClassName = "text-sm text-text-secondary"

// A 24px button around the 16px X, with the neutral overlays and a size-target-min hit area, like Label's info button.
// Not transition-colors: it would fade the focus ring in from the text color.
export const toastCloseClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center rounded-element text-icon-secondary [&_svg]:size-icon-md [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

export const STATUS_ICONS = {
  success: IconCircleCheck,
  danger: IconAlertCircle,
  warning: IconAlertTriangle,
  info: IconInfoCircle,
} as const


export type ToastVariant = NonNullable<VariantProps<typeof toastIconCva>["variant"]>

export type ToastProps = {
  variant?: ToastVariant
  /** What happened, in a few words: Changes saved. The title slot takes richer content. */
  title?: string
  /** One more sentence, when the title is not enough. */
  description?: string
  /** The close button, named Dismiss. */
  dismissible?: boolean
  /** How long it stays, in ms. Defaults to 5000, from the Toaster. Infinity keeps it until it is closed. */
  duration?: number
  defaultOpen?: boolean
  class?: HTMLAttributes["class"]
}

export type ToastActionProps = {
  /** How to do the same without the toast, for screen readers: "Undo from the History panel". */
  altText: string
  class?: HTMLAttributes["class"]
}

export type ToasterLabels = {
  /** What screen readers call the toasts: the region, and the word read before each toast. Default "Notifications". */
  region?: string
  /** The name of each toast's close button. Default "Dismiss". */
  dismiss?: string
}

export const DEFAULT_LABELS: Required<ToasterLabels> = { region: "Notifications", dismiss: "Dismiss" }

export type ToasterProps = {
  /** Where the toasts show: a corner, or the center of the top or bottom edge. A toast() call can pick its own. Default "bottom-right". */
  position?: ToastPosition
  /** Overlap the toasts, newest in front, and spread them out on hover or focus. Off, they sit in a column. */
  stack?: boolean
  /** How many toasts show at once. Older ones wait, hidden, until a newer one closes. */
  maxVisible?: number
  /** The words screen readers hear, in the page's language. label, when set, still names the region. */
  labels?: ToasterLabels
  /** The name of the region. {hotkey} stands for F8. */
  label?: string
  class?: HTMLAttributes["class"]
}

// One list of open toasts, so a toast can be shown from any event handler. The first mounted Toaster shows them; a
// second one, such as a preview in a docs page, shows only the toasts it is given in its slot, because two lists would
// show each toast twice.
export type ToastOptions = Pick<ToastProps, "variant" | "title" | "description" | "dismissible" | "duration"> & {
  /** One ToastAction, such as Undo, as a render function: () => h(ToastAction, { altText }, () => "Undo"). */
  action?: () => VNode
  /** The corner or edge it shows in. Defaults to the position of the Toaster. */
  position?: ToastPosition
  /** Reuse an id to replace the toast that has it, such as one Saved toast however often the user saves. */
  id?: string
}
// A closed record stays in the list until its exit animation has played, so the toast can leave instead of vanishing.
// The key changes when a toast is replaced, so the new one starts its own timer and is announced again.
export type ToastRecord = Omit<ToastOptions, "id"> & { id: string; key: string; open: boolean }

export const toastRecords = shallowRef<ToastRecord[]>([])
let nextId = 0
let nextKey = 0

/** Shows a toast in the Toaster and returns its id. Call it from an event handler, after the action it reports. */
function showToast({ id = `toast${++nextId}`, ...options }: ToastOptions): string {
  if (typeof window === "undefined") return id
  const key = String(++nextKey)
  toastRecords.value = [...toastRecords.value.filter((r) => r.id !== id), { id, key, open: true, ...options }]
  return id
}

// Longer than any exit. A closed record is dropped after it even if no exit animation ran (styles missing).
const FORGET_AFTER = 1000

export function closeToasts(keys: string[]) {
  if (keys.length === 0 || typeof window === "undefined") return
  toastRecords.value = toastRecords.value.map((r) => (keys.includes(r.key) ? { ...r, open: false } : r))
  for (const key of keys) setTimeout(() => forgetToast(key), FORGET_AFTER)
}

export function forgetToast(key: string) {
  if (toastRecords.value.some((r) => r.key === key)) toastRecords.value = toastRecords.value.filter((r) => r.key !== key)
}

export const toast = Object.assign(showToast, {
  /** With an id, that toast closes; without one, every toast does. */
  dismiss: (id?: string) => closeToasts(toastRecords.value.filter((r) => r.open && (id === undefined || r.id === id)).map((r) => r.key)),
})

// The mounted Toasters in mount order. The first one shows the toast() toasts.
export const mountedToasters = shallowRef<object[]>([])

// Each provided to the parts inside: the Toaster's words, the position of the group a Toast renders in, and the group.
export const toastLabelsKey: InjectionKey<Ref<Required<ToasterLabels>>> = Symbol("toast-labels")
export const toastPositionKey: InjectionKey<Ref<ToastPosition>> = Symbol("toast-position")

export type ToastGroupContext = {
  viewport: Ref<HTMLOListElement | null>
  /** True while the pointer is over the toasts or focus is in them: every timer waits. */
  paused: Ref<boolean>
  region: Ref<string>
  duration: number
  swipeThreshold: number
}
export const toastGroupKey: InjectionKey<ToastGroupContext> = Symbol("toast-group")

/** What a ToastAction or ToastClose inside a toast calls to close it. */
export const toastCloseKey: InjectionKey<() => void> = Symbol("toast-close")

export const TOAST_DURATION = 5000
export const SWIPE_THRESHOLD = 50

// How far each toast behind the front one peeks out, and how much smaller it gets, per step back.
const STACK_SCALE_STEP = 0.05

/**
 * Lays out the toasts of a stacked Toaster. Collapsed, they overlap: the newest in front, each older one shrunk to the
 * height of the front one and moved up by the gap, so its top edge shows. Expanded, they sit one above the other with
 * the gap between them. Past maxVisible the oldest are hidden, also from assistive technology and Tab, until a newer
 * one closes. Returns the cleanup.
 */
export function layoutToastStack(list: HTMLOListElement, enabled: boolean, expanded: boolean, maxVisible: number, edge: "top" | "bottom") {
  const items = () => [...list.children].filter((child): child is HTMLElement => child instanceof HTMLElement && child.dataset.slot === "toast")
  const reset = (item: HTMLElement) => {
    for (const property of ["translate", "scale", "maxHeight", "overflow", "visibility", "zIndex"] as const) item.style[property] = ""
    delete item.dataset.stackIndex
    delete item.dataset.stackY
    delete item.dataset.stackHidden
    delete item.dataset.stackBehind
  }
  const layout = () => {
    const all = items()
    if (!enabled) {
      all.forEach(reset)
      list.style.minHeight = ""
      list.style.removeProperty("--toast-stack-expanded-height")
      return
    }
    // A closing toast keeps its place while it leaves; the rest close up behind it.
    const open = all.filter((item) => item.dataset.state !== "closed").reverse()
    // The bridge below a toast would count in its scrollHeight, so it is taken off before measuring.
    for (const item of all) delete item.dataset.stackBehind
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0
    const heights = open.map((item) => item.scrollHeight + (item.offsetHeight - item.clientHeight))
    const front = heights[0] ?? 0
    // Older toasts peek out away from the edge: up from the bottom, down from the top.
    const direction = edge === "bottom" ? -1 : 1
    let offset = 0
    open.forEach((item, index) => {
      const hidden = index >= maxVisible
      const y = index === 0 ? 0 : direction * (expanded ? offset : index * gap)
      offset += heights[index] + gap
      item.dataset.stackIndex = String(index)
      item.dataset.stackY = String(y)
      if (index > 0) item.dataset.stackBehind = ""
      if (hidden) item.dataset.stackHidden = ""
      else delete item.dataset.stackHidden
      // The front toast keeps no inline position, so it rises in like any toast.
      item.style.translate = y === 0 ? "" : `0 ${y}px`
      item.style.scale = expanded || index === 0 ? "" : String(Math.max(0, 1 - index * STACK_SCALE_STEP))
      item.style.maxHeight = expanded || index === 0 ? "" : `${front}px`
      item.style.overflow = expanded || index === 0 ? "" : "hidden"
      item.style.visibility = hidden ? "hidden" : ""
    })
    // The viewport grows over the whole stack, so the pointer can move across the gaps without collapsing it.
    const shown = Math.min(open.length, maxVisible)
    const spread = heights.slice(0, shown).reduce((sum, h) => sum + h, 0) + gap * Math.max(0, shown - 1)
    const height = expanded ? spread : front + gap * Math.max(0, shown - 1)
    const padding = parseFloat(getComputedStyle(list).paddingTop) + parseFloat(getComputedStyle(list).paddingBottom) || 0
    list.style.minHeight = open.length > 1 ? `${height + padding}px` : ""
    // The spread-out height, collapsed or not, so a Toaster laid out in the page (a docs demo) can keep that room and
    // not grow when the stack spreads out.
    if (open.length > 1) list.style.setProperty("--toast-stack-expanded-height", `${spread + padding}px`)
    else list.style.removeProperty("--toast-stack-expanded-height")
  }
  layout()
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => layout())
  const watchSizes = () => {
    sizes?.disconnect()
    for (const item of items()) sizes?.observe(item)
  }
  watchSizes()
  // A toast arrives or leaves, or starts to close.
  const changes = new MutationObserver((mutations) => {
    if (!mutations.some((m) => m.type === "childList" || (m.target.parentElement === list && m.attributeName?.endsWith("state")))) return
    watchSizes()
    layout()
  })
  changes.observe(list, { childList: true, subtree: true, attributes: true })
  return () => {
    changes.disconnect()
    sizes?.disconnect()
    if (!enabled) return
    for (const item of items()) reset(item)
    list.style.minHeight = ""
    list.style.removeProperty("--toast-stack-expanded-height")
  }
}
