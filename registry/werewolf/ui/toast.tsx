"use client"

import * as React from "react"
import * as ToastPrimitive from "@radix-ui/react-toast"
import { IconCircleCheck, IconInfoCircle, IconAlertCircle, IconAlertTriangle, IconX } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentControl } from "@/registry/werewolf/lib/agent-control"
import { Button } from "@/registry/werewolf/ui/button"

// Token bindings mirror components/toast.spec.json. A short message about something the user just did, on the raised
// surface with a border and a medium shadow, stacked in a corner or at the top or bottom center of the screen. A status
// shows as an icon in its text color; the surface stays neutral.
type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"

const TOAST_POSITIONS: readonly ToastPosition[] = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"]

const toastViewportBaseClassName = "pointer-events-none fixed z-toast flex max-h-dvh w-full max-w-panel-md flex-col gap-sm p-lg outline-hidden"

const safeBottom = "pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]"
const safeTop = "pt-[calc(var(--spacing-lg)+var(--spacing-safe-top))]"
const safeSides = "pl-[calc(var(--spacing-lg)+var(--spacing-safe-left))] pr-[calc(var(--spacing-lg)+var(--spacing-safe-right))]"

const toastViewportPositionClassNames: Record<ToastPosition, string> = {
  "bottom-right": `end-0 bottom-0 ${safeBottom} ${safeSides}`,
  "bottom-left": `start-0 bottom-0 ${safeBottom} ${safeSides}`,
  "bottom-center": `inset-x-0 bottom-0 mx-auto ${safeBottom} ${safeSides}`,
  "top-right": `end-0 top-0 ${safeTop} ${safeSides}`,
  "top-left": `start-0 top-0 ${safeTop} ${safeSides}`,
  "top-center": `inset-x-0 top-0 mx-auto ${safeTop} ${safeSides}`,
}

const toastViewportClassName = `${toastViewportBaseClassName} ${toastViewportPositionClassNames["bottom-right"]}`

// A toast rises in from the edge it sits on and leaves the way a swipe dismisses it: sideways in a corner, back to the
// edge at the center. Written out in full so Tailwind finds each class.
const toastMotionClassNames: Record<ToastPosition, string> = {
  "bottom-right": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-right",
  "bottom-left": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-left",
  "bottom-center": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-bottom",
  "top-right": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-right",
  "top-left": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-left",
  "top-center": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
}

const SWIPE_DIRECTIONS = {
  "bottom-right": "right",
  "top-right": "right",
  "bottom-left": "left",
  "top-left": "left",
  "bottom-center": "down",
  "top-center": "up",
} as const satisfies Record<ToastPosition, "right" | "left" | "up" | "down">

const toastBaseClassName = [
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

const toastClassName = `${toastBaseClassName} ${toastMotionClassNames["bottom-right"]}`

// Stack mode: every toast sits in the same grid cell at the edge of the Toaster, the newest in front. Each older one
// shrinks from the edge it hangs on and peeks out beyond the one in front of it.
const toastStackClassName = "grid items-end *:col-start-1 *:row-start-1 *:origin-top"
const toastStackTopClassName = "grid items-start *:col-start-1 *:row-start-1 *:origin-bottom"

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

const toastIconVariants = (...args: Parameters<typeof toastIconCva>) => cn(toastIconCva(...args))

const toastTextClassName = "flex min-w-0 flex-1 flex-col gap-xs"
const toastTitleClassName = "text-sm font-medium text-text-primary"
const toastDescriptionClassName = "text-sm text-text-secondary"

// A 24px button around the 16px X, with the neutral overlays and a size-target-min hit area, like Label's info button.
// Not transition-colors: it would fade the focus ring in from the text color.
const toastCloseClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center rounded-element text-icon-secondary [&_svg]:size-icon-md [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

const STATUS_ICONS = {
  success: IconCircleCheck,
  danger: IconAlertCircle,
  warning: IconAlertTriangle,
  info: IconInfoCircle,
} as const

// The position of the Toaster a Toast renders in, so it knows which way it enters, leaves and swipes.
const ToastPositionContext = React.createContext<ToastPosition>("bottom-right")

// True while every timer in the Toaster waits.
const ToastPausedContext = React.createContext(false)

const TOAST_DURATION = 5000

// A toast times itself: the primitive's own timer keeps its paused mark after the last toast leaves, so no later toast
// would close, and it also waits for a pointer or a focus that is not on a toast.
function useToastTimer(open: boolean, duration: number, close: () => void) {
  const paused = React.useContext(ToastPausedContext)
  const timer = React.useRef<{ of: number | undefined; left: number }>({ of: undefined, left: 0 })
  const closeRef = React.useRef(close)
  React.useEffect(() => {
    closeRef.current = close
  })
  React.useEffect(() => {
    if (!open) {
      timer.current.of = undefined
      return
    }
    if (timer.current.of !== duration) timer.current = { of: duration, left: duration }
    if (paused || !Number.isFinite(duration)) return
    const startedAt = Date.now()
    const timeout = setTimeout(() => closeRef.current(), Math.max(0, timer.current.left))
    return () => {
      clearTimeout(timeout)
      timer.current.left -= Date.now() - startedAt
    }
  }, [open, duration, paused])
}

// A page nobody can see. A frame that loses focus to the page around it is still in sight, so only a top page counts
// a lost focus.
function useInBackground() {
  const [background, setBackground] = React.useState(false)
  React.useEffect(() => {
    let blurred = false
    const check = () => setBackground(document.hidden || blurred)
    const blur = () => {
      blurred = window.parent === window
      check()
    }
    const focus = () => {
      blurred = false
      check()
    }
    check()
    window.addEventListener("blur", blur)
    window.addEventListener("focus", focus)
    document.addEventListener("visibilitychange", check)
    return () => {
      window.removeEventListener("blur", blur)
      window.removeEventListener("focus", focus)
      document.removeEventListener("visibilitychange", check)
    }
  }, [])
  return background
}

type ToastVariant = NonNullable<VariantProps<typeof toastIconCva>["variant"]>

type ToastProps = Omit<React.ComponentProps<typeof ToastPrimitive.Root>, "title" | "type"> & {
  variant?: ToastVariant
  /** What happened, in a few words: Changes saved. */
  title: React.ReactNode
  /** One more sentence, when the title is not enough. */
  description?: React.ReactNode
  /** One ToastAction, such as Undo. */
  action?: React.ReactElement
  /** The close button, named Dismiss. */
  dismissible?: boolean
}

// Polite: a toast never interrupts what a screen reader is reading. Errors that block work belong in the page.
function Toast({
  className,
  variant = "default",
  title,
  description,
  action,
  dismissible = true,
  children,
  onSwipeMove,
  onSwipeCancel,
  ref,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  duration,
  ...props
}: ToastProps) {
  const Icon = variant === "default" ? undefined : STATUS_ICONS[variant]
  const toastRef = React.useRef<HTMLLIElement>(null)
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen)
  const open = openProp ?? ownOpen
  const setOpen = (next: boolean) => {
    setOwnOpen(next)
    onOpenChange?.(next)
  }
  useToastTimer(open, duration || TOAST_DURATION, () => {
    // Focus would be lost with the toast: it goes to the list of toasts instead.
    if (toastRef.current?.contains(document.activeElement)) toastRef.current.parentElement?.focus()
    setOpen(false)
  })
  const setRefs = React.useMemo(() => composeRefs(toastRef, ref), [ref])
  // Read-only for an agent: the feedback a person reads after an action. Its action Button is listed on its own.
  const slotText = (selector: string) => (toastRef.current?.querySelector(selector)?.textContent ?? "").replace(/\s+/g, " ").trim()
  useAgentControl({
    kind: "toast",
    name: () => slotText('[data-slot="toast-title"]'),
    element: () => (toastRef.current?.getAttribute("data-state") === "closed" ? null : toastRef.current),
    state: () => {
      const text = slotText('[data-slot="toast-description"]')
      return { variant, title: slotText('[data-slot="toast-title"]'), ...(text ? { description: text } : {}) }
    },
    actions: {},
  })
  const position = React.useContext(ToastPositionContext)
  const vertical = position.endsWith("center")
  return (
    <ToastPrimitive.Root
      ref={setRefs}
      data-slot="toast"
      data-variant={variant}
      type="background"
      open={open}
      onOpenChange={setOpen}
      duration={Number.POSITIVE_INFINITY}
      className={cn(toastBaseClassName, toastMotionClassNames[position], className)}
      // The toast moves with the swipe. Set on the toast itself, not through a variable its children would inherit.
      // In a stack it keeps its place in the stack while it moves along the swipe axis.
      onSwipeMove={(event) => {
        const stackY = Number(event.currentTarget.dataset.stackY ?? 0)
        const { x, y } = event.detail.delta
        event.currentTarget.style.translate = vertical ? `0 ${stackY + y}px` : `${x}px ${stackY}px`
        onSwipeMove?.(event)
      }}
      onSwipeCancel={(event) => {
        const y = event.currentTarget.dataset.stackY
        event.currentTarget.style.translate = y ? `0 ${y}px` : ""
        onSwipeCancel?.(event)
      }}
      {...props}
    >
      {Icon && (
        <span data-slot="toast-icon" aria-hidden="true" className={toastIconVariants({ variant })}>
          <Icon size={16} />
        </span>
      )}
      <div className={toastTextClassName}>
        <ToastTitle>{title}</ToastTitle>
        {description && <ToastDescription>{description}</ToastDescription>}
        {children}
      </div>
      {action}
      {dismissible && <ToastClose />}
    </ToastPrimitive.Root>
  )
}

function ToastTitle({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Title>) {
  return <ToastPrimitive.Title data-slot="toast-title" className={cn(toastTitleClassName, className)} {...props} />
}

function ToastDescription({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Description>) {
  return <ToastPrimitive.Description data-slot="toast-description" className={cn(toastDescriptionClassName, className)} {...props} />
}

type ToastActionProps = Omit<React.ComponentProps<typeof ToastPrimitive.Action>, "asChild"> & {
  /** How to do the same without the toast, for screen readers: "Undo from the History panel". */
  altText: string
}

// One small secondary button. The toast closes when it is pressed.
function ToastAction({ altText, children, ...props }: ToastActionProps) {
  return (
    <ToastPrimitive.Action data-slot="toast-action" altText={altText} asChild {...props}>
      <Button variant="secondary" size="sm">
        {children}
      </Button>
    </ToastPrimitive.Action>
  )
}

type ToasterLabels = {
  /** What screen readers call the toasts: the region, and the word read before each toast. Default "Notifications". */
  region?: string
  /** The name of each toast's close button. Default "Dismiss". */
  dismiss?: string
}

const DEFAULT_LABELS: Required<ToasterLabels> = { region: "Notifications", dismiss: "Dismiss" }

// The Toaster's words, for the close buttons of the toasts inside it, toast() toasts and state toasts alike.
const ToastLabelsContext = React.createContext<Required<ToasterLabels>>(DEFAULT_LABELS)

function ToastClose({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Close>) {
  const words = React.useContext(ToastLabelsContext)
  return (
    <ToastPrimitive.Close data-slot="toast-close" className={cn(toastCloseClassName, className)} {...props}>
      <IconX size={16} aria-hidden="true" />
      <span className="sr-only">{words.dismiss}</span>
    </ToastPrimitive.Close>
  )
}

// One list of open toasts, so a toast can be shown from any event handler. The first mounted Toaster shows them; a
// second one, such as a preview in a docs page, shows only the toasts it is given as children, because two lists would show each toast twice.
type ToastOptions = Pick<ToastProps, "variant" | "title" | "description" | "action" | "dismissible" | "duration"> & {
  /** The corner or edge it shows in. Defaults to the position of the Toaster. */
  position?: ToastPosition
  /** Reuse an id to replace the toast that has it, such as one Saved toast however often the user saves. */
  id?: string
}
// A closed record stays in the list until its exit animation has played, so the toast can leave instead of vanishing.
// The key changes when a toast is replaced, so the new one starts its own timer and is announced again.
type ToastRecord = Omit<ToastOptions, "id"> & { id: string; key: string; open: boolean }

const NO_TOASTS: ToastRecord[] = []
let records: ToastRecord[] = NO_TOASTS
let nextId = 0
let nextKey = 0
const listeners = new Set<() => void>()

function update(next: ToastRecord[]) {
  records = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Shows a toast in the Toaster and returns its id. Call it from an event handler, after the action it reports. */
function toast({ id = `toast${++nextId}`, ...options }: ToastOptions): string {
  const key = String(++nextKey)
  update([...records.filter((r) => r.id !== id), { id, key, open: true, ...options }])
  return id
}

// Longer than any exit. A closed record is dropped after it even if no exit animation ran (styles missing).
const FORGET_AFTER = 1000

function close(keys: string[]) {
  if (keys.length === 0) return
  update(records.map((r) => (keys.includes(r.key) ? { ...r, open: false } : r)))
  for (const key of keys) setTimeout(() => forget(key), FORGET_AFTER)
}

/** With an id, that toast closes; without one, every toast does. */
toast.dismiss = (id?: string) => {
  close(records.filter((r) => r.open && (id === undefined || r.id === id)).map((r) => r.key))
}

function forget(key: string) {
  if (records.some((r) => r.key === key)) update(records.filter((r) => r.key !== key))
}

// The mounted Toasters in mount order. The first one shows the toast() toasts.
let toasters: object[] = []
const toasterListeners = new Set<() => void>()

function subscribeToasters(listener: () => void) {
  toasterListeners.add(listener)
  return () => {
    toasterListeners.delete(listener)
  }
}

function setToasters(next: object[]) {
  toasters = next
  for (const listener of toasterListeners) listener()
}

function useShowsToasts() {
  const [self] = React.useState(() => ({}))
  React.useLayoutEffect(() => {
    setToasters([...toasters, self])
    return () => setToasters(toasters.filter((t) => t !== self))
  }, [self])
  return React.useSyncExternalStore(
    subscribeToasters,
    () => toasters[0] === self,
    () => false,
  )
}

// How far each toast behind the front one peeks out, and how much smaller it gets, per step back.
const STACK_SCALE_STEP = 0.05

/**
 * Lays out the toasts of a stacked Toaster. Collapsed, they overlap: the newest in front, each older one shrunk to the
 * height of the front one and moved up by the gap, so its top edge shows. Expanded, they sit one above the other with
 * the gap between them. Past maxVisible the oldest are hidden, also from assistive technology and Tab, until a newer
 * one closes. Works for toast() toasts and for toasts given as children alike, since both render in the viewport.
 */
function useToastStack(viewport: React.RefObject<HTMLOListElement | null>, enabled: boolean, expanded: boolean, maxVisible: number, edge: "top" | "bottom") {
  React.useLayoutEffect(() => {
    const list = viewport.current
    if (!list) return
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
      // The viewport takes the height of the whole stack.
      const shown = Math.min(open.length, maxVisible)
      const spread = heights.slice(0, shown).reduce((sum, h) => sum + h, 0) + gap * Math.max(0, shown - 1)
      const height = expanded ? spread : front + gap * Math.max(0, shown - 1)
      const padding = parseFloat(getComputedStyle(list).paddingTop) + parseFloat(getComputedStyle(list).paddingBottom) || 0
      list.style.minHeight = open.length > 1 ? `${height + padding}px` : ""
      // The spread-out height, collapsed or not, so a Toaster laid out in the page (a docs demo) can keep that room
      // and not grow when the stack spreads out.
      if (open.length > 1) list.style.setProperty("--toast-stack-expanded-height", `${spread + padding}px`)
      else list.style.removeProperty("--toast-stack-expanded-height")
    }
    layout()
    const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => layout())
    const watch = () => {
      sizes?.disconnect()
      for (const item of items()) sizes?.observe(item)
    }
    watch()
    // A toast arrives or leaves, or starts to close.
    const changes = new MutationObserver((mutations) => {
      if (!mutations.some((m) => m.type === "childList" || (m.target.parentElement === list && m.attributeName?.endsWith("state")))) return
      watch()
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
  }, [viewport, enabled, expanded, maxVisible, edge])
}

type ToasterProps = Omit<React.ComponentProps<typeof ToastPrimitive.Viewport>, "children"> & {
  /** Toasts you show with state instead of toast(). */
  children?: React.ReactNode
  /** Where the toasts show: a corner, or the center of the top or bottom edge. A toast() call can pick its own. Default "bottom-right". */
  position?: ToastPosition
  /** Overlap the toasts, newest in front, and spread them out on hover or focus. Off, they sit in a column. */
  stack?: boolean
  /** How many toasts show at once. Older ones wait, hidden, until a newer one closes. */
  maxVisible?: number
  /** The words screen readers hear, in the page's language. label, when set, still names the region. */
  labels?: ToasterLabels
}

type ToasterGroupProps = Omit<ToasterProps, "labels"> & {
  position: ToastPosition
  words: Required<ToasterLabels>
  shown: ToastRecord[]
}

// The toasts of one position: its own provider, viewport and stack, since a viewport sits in one place on the screen.
function ToasterGroup({ className, children, position, stack = true, maxVisible = 3, words, shown, label, ...props }: ToasterGroupProps) {
  const viewport = React.useRef<HTMLOListElement>(null)
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [keyboard, setKeyboard] = React.useState(false)
  const background = useInBackground()
  const expanded = stack && (hovered || focused)
  const edge = position.startsWith("top") ? "top" : "bottom"
  // Spread out while the pointer is over the stack or focus is in it: F8, Tab, or a tap on a toast. The timers wait for
  // keyboard focus only, since the focus a press leaves behind would hold them. The toasts reach the viewport through a
  // portal, so their events never get to its React handlers: these listeners sit on the element itself.
  React.useEffect(() => {
    const list = viewport.current
    if (!list) return
    const enter = () => setHovered(true)
    const leave = () => setHovered(false)
    const focusIn = (event: FocusEvent) => {
      setFocused(true)
      setKeyboard((event.target as Element).matches(":focus-visible"))
    }
    const focusOut = (event: FocusEvent) => {
      if (list.contains(event.relatedTarget as Node | null)) return
      setFocused(false)
      setKeyboard(false)
    }
    // A key pressed here is keyboard use, also F8 on a list a press had already focused, which gets no new focus.
    const keyDown = () => setKeyboard(true)
    list.addEventListener("keydown", keyDown)
    list.addEventListener("pointerenter", enter)
    list.addEventListener("pointerleave", leave)
    list.addEventListener("focusin", focusIn)
    list.addEventListener("focusout", focusOut)
    return () => {
      list.removeEventListener("keydown", keyDown)
      list.removeEventListener("pointerenter", enter)
      list.removeEventListener("pointerleave", leave)
      list.removeEventListener("focusin", focusIn)
      list.removeEventListener("focusout", focusOut)
    }
  }, [])
  useToastStack(viewport, stack, expanded, Math.max(1, maxVisible), edge)
  return (
    <ToastPositionContext.Provider value={position}>
      <ToastPausedContext.Provider value={hovered || keyboard || background}>
        <ToastPrimitive.Provider label={words.region} swipeDirection={SWIPE_DIRECTIONS[position]}>
          {shown.map(({ id, key, open, position: _position, ...options }) => (
            <Toast
              key={key}
              {...options}
              open={open}
              onOpenChange={(next) => (next ? undefined : close([key]))}
              // Leaves the list once its exit has played.
              onAnimationEnd={(event) => (open || event.target !== event.currentTarget ? undefined : forget(key))}
            />
          ))}
          {children}
          <ToastPrimitive.Viewport
            ref={viewport}
            data-slot="toast-viewport"
            data-position={position}
            data-stack={stack || undefined}
            data-expanded={expanded || undefined}
            className={cn(
              toastViewportBaseClassName,
              toastViewportPositionClassNames[position],
              stack ? (edge === "top" ? toastStackTopClassName : toastStackClassName) : edge === "top" && "flex-col-reverse",
              className,
            )}
            label={label ?? `${words.region} ({hotkey})`}
            {...props}
          />
        </ToastPrimitive.Provider>
      </ToastPausedContext.Provider>
    </ToastPositionContext.Provider>
  )
}

// Mount one Toaster at the root of the app. F8 moves focus to the toasts.
function Toaster({ children, position = "bottom-right", labels, ...props }: ToasterProps) {
  const region = labels?.region ?? DEFAULT_LABELS.region
  const dismiss = labels?.dismiss ?? DEFAULT_LABELS.dismiss
  const words = React.useMemo(() => ({ region, dismiss }), [region, dismiss])
  const showsToasts = useShowsToasts()
  const all = React.useSyncExternalStore(subscribe, () => records, () => NO_TOASTS)
  const shown = showsToasts ? all : NO_TOASTS
  // The Toaster's own position always has a viewport, for its children and the F8 hotkey. A toast() call that picks
  // another position adds a viewport there for as long as it has toasts.
  const used = new Set(shown.map((record) => record.position ?? position))
  const positions = TOAST_POSITIONS.filter((p) => p === position || used.has(p))
  return (
    <ToastLabelsContext.Provider value={words}>
      {positions.map((p) => (
        <ToasterGroup
          key={p}
          {...props}
          position={p}
          words={words}
          shown={shown.filter((record) => (record.position ?? position) === p)}
        >
          {p === position ? children : undefined}
        </ToasterGroup>
      ))}
    </ToastLabelsContext.Provider>
  )
}

export {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastTitle,
  Toaster,
  toast,
  toastClassName,
  toastCloseClassName,
  toastDescriptionClassName,
  toastIconVariants,
  toastStackClassName,
  toastStackTopClassName,
  toastMotionClassNames,
  toastTextClassName,
  toastTitleClassName,
  toastViewportClassName,
  TOAST_POSITIONS,
  type ToastActionProps,
  type ToastOptions,
  type ToastProps,
  type ToasterLabels,
  type ToasterProps,
  type ToastPosition,
}
