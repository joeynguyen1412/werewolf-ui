"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { IconX } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { followKeyboard } from "@/registry/werewolf/lib/sheet-keyboard"
import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentLayer } from "@/registry/werewolf/lib/agent-control"
import {
  dialogCloseClassName,
  dialogDescriptionClassName,
  dialogFooterClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"

// Token bindings mirror components/sheet.spec.json. A dialog that slides in from an edge of the screen and fills it
// along that edge: Dialog's scrim, raised surface, shadow-high and close button, with the border and the page corners
// only on the side that faces the content.
const sheetContentCva = cva(
  [
    "fixed z-overlay flex flex-col gap-lg",
    "border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xl font-sans text-text-primary shadow-high",
    "outline-hidden focus-visible:focus-ring",
    // Slides in from its edge on open, only when the user allows motion; otherwise it fades in. On close it slides back
    // out to the same edge (duration-medium, ease-exit), or fades out. A bottom sheet moves on the spring instead: below.
    "transition-[translate,opacity] duration-slow ease-enter starting:opacity-0",
    // Swipe to dismiss (side bottom): the panel follows the finger with no transition, then settles back on the spring
    // (duration-spring, ease-spring). Under reduced motion it jumps back without moving.
    "data-[swipe=dragging]:transition-none data-[swipe=settling]:duration-spring data-[swipe=settling]:ease-spring motion-reduce:data-[swipe=settling]:transition-none",
  ],
  {
    variants: {
      // Each side adds the safe area insets of the screen edges it touches to its spacing-xl padding.
      side: {
        top: "inset-x-0 top-0 overflow-y-auto border-b pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
        right: "inset-y-0 right-0 w-full overflow-y-auto border-s pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:translate-x-full data-[state=closed]:animate-exit-slide-right",
        // Like the iOS system sheet, a bottom sheet presents and dismisses on a critically damped spring (duration-spring,
        // ease-spring) and never fades while it moves. Under reduced motion it fades in and out like the other sides.
        // On wide screens it caps at size-panel-xl (640px) and centers horizontally. At rest it hugs content up to its
        // size cap; taller content can expand up to the viewport minus the top safe area and spacing-lg.
        // While the on-screen keyboard is open (data-keyboard, lib/sheet-keyboard) the sheet reaches down behind it. The
        // covered part is a clear bottom border, which shows the sheet's own fill and stays out of the scrolling area. The
        // rest is no taller than the visible viewport minus the top safe area. When the header and the footer leave a field
        // too little room (tight), the whole sheet scrolls.
        // Write data-[keyboard], not data-keyboard: only the bracket form sorts after data-[detent=expanded] and caps it too.
        bottom: [
          "inset-x-0 mx-auto bottom-0 w-full max-w-panel-xl overflow-hidden border-t sm:border-x pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]",
          "motion-safe:starting:translate-y-full motion-safe:transition-[translate,height,max-height] motion-safe:duration-spring motion-safe:ease-spring data-[state=closed]:animate-exit-spring-bottom",
          "data-[detent=expanded]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]",
          "data-[resizing=true]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]",
          "data-[keyboard]:max-h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))] data-[keyboard]:border-b-(length:--sheet-keyboard-inset) data-[keyboard]:border-b-transparent data-[keyboard]:pb-xl",
          "data-[keyboard=tight]:overflow-y-auto motion-safe:scroll-smooth",
        ],
        left: "inset-y-0 left-0 w-full overflow-y-auto border-e pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:-translate-x-full data-[state=closed]:animate-exit-slide-left",
      },
      // Width for left and right, resting height cap for top and bottom. full uses the expanded detent on bottom
      // (reserving the top safe area and spacing-lg) and covers the full side elsewhere.
      size: {
        sm: "",
        md: "",
        lg: "",
        full: "",
      },
    },
    compoundVariants: [
      { side: ["left", "right"], size: "sm", className: "max-w-panel-sm" },
      { side: ["left", "right"], size: "md", className: "max-w-panel-lg" },
      { side: ["left", "right"], size: "lg", className: "max-w-2xl" },
      { side: ["top", "bottom"], size: "sm", className: "max-h-1/3" },
      { side: ["top", "bottom"], size: "md", className: "max-h-1/2" },
      { side: ["top", "bottom"], size: "lg", className: "max-h-3/4" },
      { side: "top", size: "full", className: "h-dvh" },
      {
        side: "bottom",
        size: "full",
        className:
          "h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))] data-[keyboard]:h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))]",
      },
      // Deep shell corners on the two corners that face the content. Bottom full keeps shell corners because it stops
      // below the top safe area and spacing-lg; top, left and right full stay flush with the screen edges.
      { side: "top", size: ["sm", "md", "lg"], className: "rounded-b-shell" },
      { side: "right", size: ["sm", "md", "lg"], className: "rounded-s-shell" },
      { side: "bottom", size: ["sm", "md", "lg", "full"], className: "rounded-t-shell" },
      { side: "left", size: ["sm", "md", "lg"], className: "rounded-e-shell" },
    ],
    defaultVariants: {
      side: "right",
      size: "md",
    },
  }
)

const sheetContentVariants = (...args: Parameters<typeof sheetContentCva>) => cn(sheetContentCva(...args))

const sheetContentClassName = sheetContentVariants()

// The footer sits at the end of the panel, however short the content is.
const sheetFooterClassName = cn(dialogFooterClassName, "mt-auto")

// The scrim follows the swipe: no transition while the finger moves, so its opacity tracks the offset. Behind a bottom
// sheet it is the lighter dim of the iOS system sheet (color-overlay-scrim-sheet) and fades on the sheet's spring.
const sheetOverlayClassName = cn(
  dialogOverlayClassName,
  "data-[swipe=dragging]:transition-none",
  "data-[side=bottom]:bg-overlay-scrim-sheet data-[side=bottom]:motion-safe:duration-spring data-[side=bottom]:motion-safe:ease-spring data-[side=bottom]:data-[state=closed]:animate-exit-spring-fade"
)

// The drag handle of a bottom sheet, like the system grabber: a centered row, and in it a small rounded bar. When the
// sheet has two detents (resting and expanded), tapping or activating it toggles between them; when it has only one
// detent, it stays a decorative drag cue. The row is where a drag can always start, and the bar's hit area keeps it easy
// to grab.
const sheetHandleRowClassName = "flex touch-none select-none justify-center self-stretch pt-2xs"

const sheetHandleClassName = [
  "relative w-11 h-(--spacing-xs) shrink-0 cursor-grab rounded-full bg-(--color-border-strong)",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

// The release rule from components/sheet.spec.json (swipeToDismiss), shared with the native runtimes: moving between
// detents or dismissing happens when the drag passes a quarter of the travel distance or 80px, or the release speed is
// at least 0.5 px/ms in the travel direction.
const sheetSwipeDismiss = {
  fraction: 0.25,
  distance: 80,
  velocity: 0.5,
} as const

const sheetDetentFractions: Record<NonNullable<SheetContentProps["size"]>, number> = {
  sm: 1 / 3,
  md: 1 / 2,
  lg: 3 / 4,
  full: 1,
}

// A drag in the body must not take over a control that drags, edits, or opens an overlay on its own: a field, a
// slider, a button/link/overlay trigger, or anything marked with the data-sheet-swipe-ignore attribute.
function ownsDrag(target: Element, content: Element) {
  for (let node: Element | null = target; node && node !== content; node = node.parentElement) {
    if (node instanceof HTMLElement && (node.isContentEditable || node.dataset.sheetSwipeIgnore !== undefined)) return true
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) return true
    if (node instanceof HTMLButtonElement || node instanceof HTMLAnchorElement) return true
    const role = node.getAttribute("role")
    if (role === "slider" || role === "combobox" || role === "button" || role === "listbox" || role === "option") return true
    if (node.hasAttribute("aria-haspopup")) return true
  }
  return false
}

function Sheet({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay data-slot="sheet-overlay" className={cn(sheetOverlayClassName, className)} {...props} />
}

type SheetContentProps = React.ComponentProps<typeof DialogPrimitive.Content> &
  VariantProps<typeof sheetContentCva> & {
    /** The corner close button. Hide it only when the footer has a Cancel or Close. */
    showCloseButton?: boolean
    /** side bottom only: drag the sheet down to close it, with a drag handle at the top, like the iOS system sheet. */
    swipeToDismiss?: boolean
    /** Accessible name of the drag handle when the sheet can resize between resting and expanded detents. */
    handleLabel?: string
  }

type SheetDetent = "resting" | "expanded"

type Swipe = {
  pointerId: number
  startX: number
  startY: number
  lastY: number
  lastTime: number
  velocity: number
  startDetent: SheetDetent
  startHeight: number
  restingHeight: number
  expandedHeight: number
  moved: boolean
  offset: number
  heightDelta: number
}

/**
 * Two-detent drag and swipe-to-dismiss on a bottom sheet: at rest it hugs content up to its size cap, taller content
 * expands up to the viewport minus the top safe area and spacing-lg, and pulling down collapses then dismisses.
 */
function useSheetSwipe(
  isBottom: boolean,
  swipeToDismiss: boolean,
  size: NonNullable<SheetContentProps["size"]>,
  panel: HTMLDivElement | null
) {
  const isFull = size === "full"
  const fraction = sheetDetentFractions[size]
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const bodyRef = React.useRef<HTMLDivElement | null>(null)
  const overlayRef = React.useRef<HTMLDivElement | null>(null)
  const closeRef = React.useRef<HTMLButtonElement | null>(null)
  const swipe = React.useRef<Swipe | null>(null)
  const stopTrackingRef = React.useRef<(() => void) | undefined>(undefined)
  const didDragRef = React.useRef(false)
  const restingHeightRef = React.useRef(0)
  const expandedHeightRef = React.useRef(0)
  const [detent, setDetent] = React.useState<SheetDetent>(isFull ? "expanded" : "resting")
  const [canExpand, setCanExpand] = React.useState(false)

  const measure = React.useCallback(() => {
    const content = contentRef.current
    const body = bodyRef.current
    if (!isBottom || isFull || !content || !body) {
      setCanExpand(false)
      if (isFull) setDetent("expanded")
      return
    }
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight
    const restingCap = Math.round(visibleHeight * fraction)
    const rectHeight = content.getBoundingClientRect().height
    const overflow = Math.max(0, body.scrollHeight - body.clientHeight)
    const naturalHeight = rectHeight + overflow
    const nextCanExpand = naturalHeight > restingCap + 1 && overflow > 1 || (detent === "expanded" && naturalHeight > restingCap + 1)
    if (detent === "resting" && rectHeight > 0) restingHeightRef.current = rectHeight
    else if (restingCap > 0) restingHeightRef.current = restingCap
    expandedHeightRef.current = Math.max(restingHeightRef.current, Math.min(naturalHeight, visibleHeight))
    setCanExpand(nextCanExpand)
    if (!nextCanExpand && detent === "expanded") setDetent("resting")
  }, [isBottom, isFull, fraction, detent])

  React.useEffect(() => {
    if (!isBottom) return
    if (isFull) {
      setDetent("expanded")
      setCanExpand(false)
      return
    }
    setDetent("resting")
  }, [isBottom, isFull, size])

  React.useEffect(() => {
    if (!isBottom || isFull || !panel) return
    measure()
    const body = bodyRef.current
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure())
    observer?.observe(panel)
    if (body) observer?.observe(body)
    window.addEventListener("resize", measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [isBottom, isFull, panel, measure])

  const setSwipe = (state: "dragging" | "settling" | null) => {
    for (const el of [contentRef.current, overlayRef.current]) {
      if (!el) continue
      if (state) el.dataset.swipe = state
      else delete el.dataset.swipe
    }
  }

  React.useEffect(() => {
    return () => {
      stopTrackingRef.current?.()
      stopTrackingRef.current = undefined
      swipe.current = null
    }
  }, [])

  const endTracking = React.useCallback(() => {
    swipe.current = null
    stopTrackingRef.current?.()
    stopTrackingRef.current = undefined
  }, [])

  const clearInline = () => {
    const content = contentRef.current
    if (content) {
      content.style.translate = ""
      content.style.height = ""
      delete content.dataset.resizing
    }
    if (overlayRef.current) overlayRef.current.style.opacity = ""
  }

  const cancelSwipe = React.useCallback(() => {
    const s = swipe.current
    endTracking()
    const content = contentRef.current
    if (!content || content.dataset.swipe === undefined) return
    didDragRef.current = false
    if (s) {
      try {
        content.releasePointerCapture?.(s.pointerId)
      } catch {
        // Capture may already have been lost mid-gesture.
      }
    }
    for (const el of [contentRef.current, overlayRef.current]) {
      if (el) delete el.dataset.swipe
    }
    clearInline()
  }, [endTracking])

  const trackSwipe = (content: HTMLDivElement, session: Swipe) => {
    stopTrackingRef.current?.()
    // Capture-phase window listeners catch pointerup/pointercancel intercepted by a portaled overlay; bubble runs
    // after panel when propagation is open, and a 0ms timer catches stopPropagation without racing panel in real browsers.
    let upTimer: ReturnType<typeof setTimeout> | undefined
    const onWindowMove = (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe.current === session && !content.contains(event.target as Node)) {
        handleMove(event, event.target as Element)
      }
    }
    const onWindowUpCapture = (event: PointerEvent) => {
      if (event.pointerId !== session.pointerId) return
      clearTimeout(upTimer)
      upTimer = setTimeout(() => {
        if (swipe.current === session) cancelSwipe()
      }, 0)
    }
    const onWindowUpBubble = (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe.current === session) cancelSwipe()
    }
    const onWindowCancel = (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe.current === session) cancelSwipe()
    }
    const onLostCapture = (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe.current === session) cancelSwipe()
    }
    const onBlur = () => {
      if (swipe.current === session) cancelSwipe()
    }
    window.addEventListener("pointermove", onWindowMove)
    window.addEventListener("pointerup", onWindowUpCapture, true)
    window.addEventListener("pointerup", onWindowUpBubble)
    window.addEventListener("pointercancel", onWindowCancel, true)
    window.addEventListener("blur", onBlur)
    content.addEventListener("lostpointercapture", onLostCapture)
    stopTrackingRef.current = () => {
      clearTimeout(upTimer)
      window.removeEventListener("pointermove", onWindowMove)
      window.removeEventListener("pointerup", onWindowUpCapture, true)
      window.removeEventListener("pointerup", onWindowUpBubble)
      window.removeEventListener("pointercancel", onWindowCancel, true)
      window.removeEventListener("blur", onBlur)
      content.removeEventListener("lostpointercapture", onLostCapture)
    }
  }

  React.useEffect(() => {
    if (!isBottom || (!swipeToDismiss && !canExpand)) cancelSwipe()
  }, [isBottom, swipeToDismiss, canExpand, cancelSwipe])

  React.useEffect(() => {
    const body = bodyRef.current
    if (!isBottom || !canExpand || detent !== "resting" || !body) return
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY > 0) {
        event.preventDefault()
        setDetent("expanded")
      }
    }
    body.addEventListener("wheel", onWheel, { passive: false })
    return () => body.removeEventListener("wheel", onWheel)
  }, [isBottom, canExpand, detent, panel])

  const moveDismiss = (offset: number, height: number) => {
    const content = contentRef.current
    if (content) content.style.translate = offset > 0 ? `0 ${offset}px` : ""
    if (overlayRef.current) overlayRef.current.style.opacity = offset > 0 ? String(Math.max(0, 1 - offset / Math.max(1, height))) : ""
  }

  const toggleDetent = React.useCallback(() => {
    if (!canExpand || isFull) return
    setDetent((current) => (current === "expanded" ? "resting" : "expanded"))
  }, [canExpand, isFull])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const content = contentRef.current
    const active = isBottom && (swipeToDismiss || canExpand)
    if (!active || !content || event.button !== 0 || !event.isPrimary) return
    if (swipe.current) cancelSwipe()
    didDragRef.current = false
    if (content.dataset.swipe === "settling") setSwipe(null)
    const target = event.target as Element
    // The handle row and the header always start a drag; the body starts a swipe when it is scrolled to the top or
    // when dragging up from a resting expandable sheet.
    const onChrome = Boolean(target.closest('[data-slot="sheet-handle-row"], [data-slot="sheet-header"]'))
    const scroller = bodyRef.current ?? content
    const bodyAtTop = scroller.scrollTop <= 0 && content.scrollTop <= 0
    if (!onChrome && ownsDrag(target, content)) return
    const selection = window.getSelection()
    if (!onChrome && selection && !selection.isCollapsed && content.contains(selection.anchorNode)) return
    if (!onChrome && !bodyAtTop && !(canExpand && detent === "resting")) return
    const rectHeight = content.getBoundingClientRect().height
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight
    const restingCap = Math.round(visibleHeight * fraction)
    const restingHeight = detent === "resting" ? rectHeight : restingHeightRef.current || restingCap
    const overflow = bodyRef.current ? Math.max(0, bodyRef.current.scrollHeight - bodyRef.current.clientHeight) : 0
    const expandedHeight = Math.max(restingHeight, expandedHeightRef.current || Math.min(rectHeight + overflow, visibleHeight))
    swipe.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      startDetent: detent,
      startHeight: rectHeight,
      restingHeight,
      expandedHeight,
      moved: false,
      offset: 0,
      heightDelta: 0,
    }
    trackSwipe(content, swipe.current)
  }

  const handleMove = (
    event: { pointerId: number; pointerType: string; buttons: number; clientX: number; clientY: number; timeStamp: number },
    target: Element
  ) => {
    const s = swipe.current
    const content = contentRef.current
    if (!s || !content || event.pointerId !== s.pointerId) return
    if (!isBottom || (!swipeToDismiss && !canExpand) || (event.pointerType === "mouse" && event.buttons === 0)) {
      cancelSwipe()
      return
    }
    const dy = event.clientY - s.startY
    if (Math.abs(dy) >= 4) {
      s.moved = true
      didDragRef.current = true
    }
    const scroller = bodyRef.current ?? content
    const bodyAtTop = scroller.scrollTop <= 0 && content.scrollTop <= 0
    // A horizontal gesture (such as selecting text) stays with the content instead of capturing the pointer.
    if (!content.dataset.swipe && Math.abs(event.clientX - s.startX) > Math.abs(dy)) {
      endTracking()
      return
    }
    // A first move up when the sheet cannot expand (or is already expanded) is a scroll, not a swipe.
    if (!content.dataset.swipe && dy < 0 && (!canExpand || s.startDetent === "expanded")) {
      endTracking()
      return
    }
    // A first move down when swipeToDismiss is off and we are already at rest does nothing.
    if (!content.dataset.swipe && dy > 0 && !swipeToDismiss && (!canExpand || s.startDetent === "resting")) {
      endTracking()
      return
    }
    // From a scrolled-down body, ignore downward moves.
    if (!content.dataset.swipe && dy > 0 && !target.closest('[data-slot="sheet-handle-row"], [data-slot="sheet-header"]') && !bodyAtTop) {
      endTracking()
      return
    }
    if (dy === 0 && content.dataset.swipe === undefined) return
    if (content.dataset.swipe === undefined) {
      // Touch has implicit capture on its target; calling setPointerCapture on content drops it on touch-action: auto.
      if (event.pointerType !== "touch") {
        try {
          content.setPointerCapture?.(event.pointerId)
        } catch {
          // Synthetic pointer events may have no active pointer id to capture.
        }
      }
      setSwipe("dragging")
    }
    const elapsed = event.timeStamp - s.lastTime
    if (elapsed > 0) s.velocity = (event.clientY - s.lastY) / elapsed
    s.lastY = event.clientY
    s.lastTime = event.timeStamp

    if (canExpand && s.startDetent === "resting" && dy < 0) {
      // Expand up toward the expanded cap (CSS max-height clamps at viewport minus safe-top and spacing-lg).
      const span = Math.max(0, s.expandedHeight - s.restingHeight)
      const grown = Math.min(span, -dy)
      s.offset = 0
      s.heightDelta = grown
      content.style.translate = ""
      content.style.height = `${s.restingHeight + grown}px`
      content.dataset.resizing = "true"
      if (overlayRef.current) overlayRef.current.style.opacity = ""
      return
    }

    if (canExpand && s.startDetent === "expanded" && dy > 0) {
      // Collapse from expanded down to resting, then continue into dismiss if swipeToDismiss is enabled.
      const span = Math.max(0, s.startHeight - s.restingHeight)
      const shrunk = Math.min(span, dy)
      const extra = swipeToDismiss ? Math.max(0, dy - span) : 0
      s.heightDelta = -shrunk
      s.offset = extra
      content.style.height = `${s.startHeight - shrunk}px`
      content.dataset.resizing = "true"
      moveDismiss(extra, s.restingHeight)
      return
    }

    // Dismiss drag downward from resting (or single-detent sheet); dragging up stops at the resting place.
    content.style.height = ""
    delete content.dataset.resizing
    s.heightDelta = 0
    s.offset = swipeToDismiss ? Math.max(0, dy) : 0
    moveDismiss(s.offset, s.startHeight)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => handleMove(event, event.target as Element)

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current
    if (!s || event.pointerId !== s.pointerId) return
    if (event.defaultPrevented) {
      cancelSwipe()
      return
    }
    endTracking()
    const content = contentRef.current
    if (!content || content.dataset.swipe === undefined) return
    try {
      content.releasePointerCapture?.(event.pointerId)
    } catch {
      // Capture may already have been lost mid-gesture.
    }

    const isUp = event.type === "pointerup"
    const closes =
      isUp &&
      swipeToDismiss &&
      s.offset > 0 &&
      (s.offset >= s.restingHeight * sheetSwipeDismiss.fraction ||
        s.offset >= sheetSwipeDismiss.distance ||
        (s.startDetent === "resting" && s.velocity >= sheetSwipeDismiss.velocity))

    if (closes) {
      // The exit animations start from where the finger left the panel and the scrim. A hidden close of the primitive
      // ends the swipe, so onOpenChange(false) runs once and focus goes back to the trigger, like Escape.
      setSwipe(null)
      closeRef.current?.click()
      return
    }

    if (isUp && canExpand && s.startDetent === "resting" && s.heightDelta > 0) {
      const span = Math.max(1, s.expandedHeight - s.restingHeight)
      const expand =
        s.heightDelta >= span * sheetSwipeDismiss.fraction ||
        s.heightDelta >= sheetSwipeDismiss.distance ||
        s.velocity <= -sheetSwipeDismiss.velocity
      setDetent(expand ? "expanded" : "resting")
    } else if (isUp && canExpand && s.startDetent === "expanded" && s.heightDelta < 0) {
      const span = Math.max(1, s.startHeight - s.restingHeight)
      const shrunk = -s.heightDelta
      const collapse =
        shrunk >= span * sheetSwipeDismiss.fraction ||
        shrunk >= sheetSwipeDismiss.distance ||
        s.velocity >= sheetSwipeDismiss.velocity
      setDetent(collapse ? "resting" : "expanded")
    }

    setSwipe("settling")
    clearInline()
    const done = () => {
      if (contentRef.current?.dataset.swipe === "settling") setSwipe(null)
    }
    // Without a transition (reduced motion) transitionend never fires; the next drag clears the state instead.
    content.addEventListener("transitionend", done, { once: true })
  }

  const onBodyFocusCapture = () => {
    if (isBottom && canExpand && detent === "resting") setDetent("expanded")
  }

  const onHandleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!canExpand) return
    if (didDragRef.current) {
      event.preventDefault()
      didDragRef.current = false
      return
    }
    toggleDetent()
  }

  const onHandleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!canExpand) return
    if (event.key === "ArrowUp" || event.key === "ArrowRight" || event.key === "End") {
      event.preventDefault()
      setDetent("expanded")
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "Home") {
      event.preventDefault()
      setDetent("resting")
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      toggleDetent()
    }
  }

  return {
    contentRef,
    bodyRef,
    overlayRef,
    closeRef,
    detent,
    canExpand,
    onPointerDown,
    onPointerMove,
    onPointerEnd,
    cancelSwipe,
    onBodyFocusCapture,
    onHandleClick,
    onHandleKeyDown,
  }
}

function composeHandlers<E>(theirs: ((event: E) => void) | undefined, ours: (event: E) => void) {
  return (event: E) => {
    theirs?.(event)
    if (!(event as { defaultPrevented?: boolean }).defaultPrevented) ours(event)
  }
}

function SheetContent({
  className,
  children,
  side = "right",
  size = "md",
  showCloseButton = true,
  swipeToDismiss = true,
  handleLabel = "Resize sheet",
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: SheetContentProps) {
  const isBottom = side === "bottom"
  const resolvedSize = size ?? "md"
  // The panel mounts only while open, so the keyboard inset and detent sizing follow the node, not the component.
  const [panel, setPanel] = React.useState<HTMLDivElement | null>(null)
  const swipe = useSheetSwipe(isBottom, swipeToDismiss, resolvedSize, panel)
  React.useEffect(() => (isBottom && panel ? followKeyboard(panel) : undefined), [isBottom, panel])
  const agentRef = React.useRef<HTMLDivElement | null>(null)
  useAgentLayer(agentRef, { kind: "sheet" })
  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      swipe.contentRef.current = node
      agentRef.current = node
      setPanel(node)
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.RefObject<HTMLDivElement | null>).current = node
    },
    [ref, swipe.contentRef]
  )
  const showHandle = isBottom && (swipeToDismiss || swipe.canExpand)
  const panelClassName = cn(sheetContentVariants({ side, size: resolvedSize }), showHandle && "pt-xs", className)
  const panelTokens = panelClassName.split(/\s+/)
  const bleedX = !panelTokens.includes("p-0") && !panelTokens.includes("px-0")
  const bleedY = !panelTokens.includes("p-0") && !panelTokens.includes("py-0")
  const bodyGap = !panelTokens.includes("gap-0")
  const headerNodes: React.ReactNode[] = []
  const bodyNodes: React.ReactNode[] = []
  const footerNodes: React.ReactNode[] = []
  React.Children.forEach(children, (child) => {
    if (child == null || typeof child === "boolean" || (typeof child === "string" && child.trim() === "")) return
    if (React.isValidElement(child) && child.type === SheetHeader) headerNodes.push(child)
    else if (React.isValidElement(child) && child.type === SheetFooter) footerNodes.push(child)
    else bodyNodes.push(child)
  })
  return (
    <SheetPortal>
      <SheetOverlay ref={swipe.overlayRef} data-side={side} />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        data-size={resolvedSize}
        data-detent={isBottom ? swipe.detent : undefined}
        ref={setRefs}
        className={panelClassName}
        onPointerDown={composeHandlers(onPointerDown, swipe.onPointerDown)}
        onPointerMove={(event) => {
          onPointerMove?.(event)
          if (!event.defaultPrevented || (event.pointerType === "mouse" && event.buttons === 0)) swipe.onPointerMove(event)
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event)
          swipe.onPointerEnd(event)
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event)
          swipe.onPointerEnd(event)
        }}
        {...props}
      >
        {showHandle && (
          <div data-slot="sheet-handle-row" className={cn("shrink-0", sheetHandleRowClassName)}>
            {swipe.canExpand ? (
              <div
                data-slot="sheet-handle"
                role="slider"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label={handleLabel}
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={swipe.detent === "expanded" ? 1 : 0}
                aria-valuetext={swipe.detent === "expanded" ? "Expanded" : "Collapsed"}
                onClick={swipe.onHandleClick}
                onKeyDown={swipe.onHandleKeyDown}
                className={cn(
                  sheetHandleClassName,
                  "cursor-pointer outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring"
                )}
              />
            ) : (
              // Single-detent sheets keep the handle as a decorative drag cue only; a tap does nothing.
              <div data-slot="sheet-handle" aria-hidden="true" className={sheetHandleClassName} />
            )}
            {swipeToDismiss && (
              // Not rendered and not in the accessibility tree: a swipe past the release rule clicks it, so the close
              // goes through the primitive.
              <DialogPrimitive.Close ref={swipe.closeRef} hidden tabIndex={-1} data-slot="sheet-swipe-close" />
            )}
          </div>
        )}
        {headerNodes}
        {bodyNodes.length > 0 && (
          <div
            ref={swipe.bodyRef}
            data-slot="sheet-body"
            onFocusCapture={swipe.onBodyFocusCapture}
            className={cn(
              "flex min-h-0 flex-1 flex-col overscroll-y-contain motion-safe:scroll-smooth",
              "in-data-[keyboard=tight]:grid in-data-[keyboard=tight]:grid-cols-1 in-data-[keyboard=tight]:flex-none in-data-[keyboard=tight]:auto-rows-max in-data-[keyboard=tight]:overflow-visible",
              bodyGap && "gap-lg",
              bleedX && "-mx-xl px-xl",
              bleedY && "-my-sm py-sm",
              isBottom && swipe.canExpand && swipe.detent === "resting" ? "overflow-y-hidden touch-none in-data-[keyboard=open]:overflow-y-auto in-data-[keyboard=open]:touch-auto" : "overflow-y-auto"
            )}
          >
            {bodyNodes}
          </div>
        )}
        {footerNodes}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="sheet-close-button"
            className={cn(dialogCloseClassName, isBottom && "top-xl right-[calc(var(--spacing-xl)+var(--spacing-safe-right))]")}
          >
            <IconX size={16} />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("shrink-0", dialogHeaderClassName, className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn("shrink-0", sheetFooterClassName, className)} {...props} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="sheet-title" className={cn(dialogTitleClassName, className)} {...props} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description data-slot="sheet-description" className={cn(dialogDescriptionClassName, className)} {...props} />
  )
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
  sheetContentClassName,
  sheetContentVariants,
  sheetFooterClassName,
  sheetHandleClassName,
  sheetHandleRowClassName,
  sheetOverlayClassName,
  sheetSwipeDismiss,
  type SheetContentProps,
}
