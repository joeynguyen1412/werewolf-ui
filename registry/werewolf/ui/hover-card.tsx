"use client"

import * as React from "react"

import { Popover, PopoverAnchor, PopoverContent } from "@/registry/werewolf/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"

const HOVER_CARD_TOUCH_FOCUS_WINDOW = 800

const hoverCardContentClassName = [
  "z-popover w-panel-sm max-w-[calc(100vw-2*var(--spacing-sm))]",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md shadow-med",
  "font-sans text-md text-text-primary outline-hidden",
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

type HoverCardContextValue = {
  triggerRef: React.RefObject<HTMLElement | null>
  restoreFocusRef: React.RefObject<boolean>
  scheduleOpen: () => void
  scheduleClose: () => void
  clearTimer: () => void
  markTouch: () => void
  wasRecentlyTouched: () => boolean
  setOpen: (open: boolean) => void
}

const HoverCardContext = React.createContext<HoverCardContextValue | null>(null)

function useHoverCard(): HoverCardContextValue {
  const context = React.useContext(HoverCardContext)
  if (!context) throw new Error("HoverCard parts must sit inside a HoverCard")
  return context
}

type HoverCardProps = {
  children: React.ReactNode
  open?: boolean
  /** Initial open state. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Milliseconds before the card opens. */
  openDelay?: number
  /** Milliseconds before the card closes. */
  closeDelay?: number
}

function HoverCard({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  openDelay = 600,
  closeDelay = 300,
}: HoverCardProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const open = openProp ?? uncontrolledOpen
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTouchAtRef = React.useRef<number | null>(null)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const restoreFocusRef = React.useRef(false)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current === null) return
    clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  const setOpen = React.useCallback((nextOpen: boolean) => {
    if (nextOpen === open) return
    if (openProp === undefined) setUncontrolledOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }, [onOpenChange, open, openProp])

  const scheduleOpen = React.useCallback(() => {
    clearTimer()
    if (open) return
    timerRef.current = setTimeout(() => setOpen(true), openDelay)
  }, [clearTimer, open, openDelay, setOpen])

  const scheduleClose = React.useCallback(() => {
    clearTimer()
    if (!open) return
    timerRef.current = setTimeout(() => setOpen(false), closeDelay)
  }, [clearTimer, closeDelay, open, setOpen])

  const markTouch = React.useCallback(() => {
    lastTouchAtRef.current = Date.now()
  }, [])

  const wasRecentlyTouched = React.useCallback(() => {
    const lastTouchAt = lastTouchAtRef.current
    return lastTouchAt !== null && Date.now() - lastTouchAt < HOVER_CARD_TOUCH_FOCUS_WINDOW
  }, [])

  const context = React.useMemo<HoverCardContextValue>(
    () => ({ triggerRef, restoreFocusRef, scheduleOpen, scheduleClose, clearTimer, markTouch, wasRecentlyTouched, setOpen }),
    [clearTimer, markTouch, scheduleClose, scheduleOpen, setOpen, wasRecentlyTouched]
  )

  React.useEffect(() => clearTimer, [clearTimer])

  return (
    <HoverCardContext.Provider value={context}>
      <Popover data-slot="hover-card" modal={false} open={open} onOpenChange={setOpen}>
        {children}
      </Popover>
    </HoverCardContext.Provider>
  )
}

type HoverCardTriggerProps = React.ComponentProps<typeof PopoverAnchor>

function HoverCardTrigger({
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}: HoverCardTriggerProps) {
  const context = useHoverCard()

  return (
    <PopoverAnchor
      {...props}
      ref={(node) => { context.triggerRef.current = node }}
      data-slot="hover-card-trigger"
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        if (!event.defaultPrevented && event.pointerType !== "touch") context.scheduleOpen()
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        if (!event.defaultPrevented && event.pointerType !== "touch") context.scheduleClose()
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (!event.defaultPrevented && event.pointerType === "touch") context.markTouch()
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (!event.defaultPrevented && !context.wasRecentlyTouched()) context.scheduleOpen()
      }}
      onBlur={(event) => {
        onBlur?.(event)
        if (!event.defaultPrevented) context.scheduleClose()
      }}
    />
  )
}

type HoverCardContentProps = React.ComponentProps<typeof PopoverContent>

function HoverCardContent({
  className,
  role,
  tabIndex,
  onPointerEnter,
  onPointerLeave,
  onEscapeKeyDown,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: HoverCardContentProps) {
  const context = useHoverCard()

  return (
    <PopoverContent
      {...props}
      data-slot="hover-card-content"
      role={role ?? "none"}
      tabIndex={tabIndex ?? -1}
      className={cn(hoverCardContentClassName, className)}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        if (!event.defaultPrevented) context.clearTimer()
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        if (!event.defaultPrevented) context.scheduleClose()
      }}
      onEscapeKeyDown={(event) => {
        onEscapeKeyDown?.(event)
        if (event.defaultPrevented) return
        context.clearTimer()
        context.setOpen(false)
        context.restoreFocusRef.current = true
        event.preventDefault()
        context.triggerRef.current?.focus()
      }}
      onOpenAutoFocus={(event) => {
        onOpenAutoFocus?.(event)
        if (!event.defaultPrevented) event.preventDefault()
      }}
      onCloseAutoFocus={(event) => {
        onCloseAutoFocus?.(event)
        if (!event.defaultPrevented) event.preventDefault()
        if (context.restoreFocusRef.current) {
          context.restoreFocusRef.current = false
          context.triggerRef.current?.focus()
        }
      }}
    />
  )
}

export {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  hoverCardContentClassName,
  type HoverCardContentProps,
  type HoverCardProps,
  type HoverCardTriggerProps,
}
